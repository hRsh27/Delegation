import { memo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { BellRing, CheckCircle2, Database, Gauge, HardDriveDownload, ShieldQuestion, TrendingUp, HardDrive, HeartPulse, Layers, RefreshCw, Server, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, IconChip, InlineError, NoticeBanner, PageHeader, PANEL_CLASS, RoleChip, Skeleton } from '../../../components';
import type { Role } from '../../../api/auth';
import { useSystemHealthQuery } from './hook';
import type { HealthJob, HealthLevel, SystemHealth } from '../../../api/systemHealth';
import { formatMb, formatMs, JOB_STATUS, jobLastRun, jobTitle, LEVEL_CHIP, LEVEL_TILE, OVERALL, photoSyncText, plural, timeAgo, uptime, worstJobLevel } from './constants';

const MISSING_PREVIEW = 10;
const LIST_CLASS = cn(PANEL_CLASS, 'flex flex-col divide-y divide-border/60 overflow-hidden');

const LevelChip = ({ level, label }: { level: keyof typeof LEVEL_CHIP; label?: string }) => {
  const chip = LEVEL_CHIP[level];
  return <IconChip icon={chip.icon} tone={chip.tone} label={label ?? chip.label} className="shrink-0" />;
};

const Tile = ({ icon: Icon, title, level, children }: { icon: LucideIcon; title: string; level: HealthLevel; children: ReactNode }) => (
  <section className={cn(PANEL_CLASS, 'flex flex-col gap-3 p-4')}>
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex min-w-0 items-center gap-2 t-card font-display font-bold text-text">
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', LEVEL_TILE[level])} aria-hidden="true">
          <Icon size={16} strokeWidth={2.25} />
        </span>
        {title}
      </h2>
      <LevelChip level={level} />
    </div>
    <div className="flex flex-col gap-1 t-meta font-display text-text-muted">{children}</div>
  </section>
);

const Stat = ({ value, label }: { value: string; label: string }) => (
  <p className="flex flex-wrap items-baseline gap-x-1.5">
    <span className="t-stat font-display text-text tabular-nums">{value}</span>
    <span>{label}</span>
  </p>
);

const SectionTitle = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-2">
    <h2 className="t-section font-display font-bold text-text">{title}</h2>
    {children}
  </div>
);

const JobRow = memo(({ job }: { job: HealthJob }) => {
  const status = JOB_STATUS[job.status];
  return (
    <li className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="t-card font-display font-semibold leading-snug text-text">{jobTitle(job.name)}</p>
        <p className="t-meta font-display text-text-muted">
          {jobLastRun(job)}
          {job.failures > 0 && ` · ${job.failures} failed of ${job.runs}`}
        </p>
        {job.lastError && <p className="t-meta font-display break-words text-danger">{job.lastError}</p>}
      </div>
      <LevelChip level={status.level} label={status.label} />
    </li>
  );
});
JobRow.displayName = 'JobRow';

const OverallBanner = ({ health }: { health: SystemHealth }) => {
  const overall = OVERALL[health.overall];
  return (
    <NoticeBanner tone={overall.tone} icon={overall.icon} className="rounded-2xl p-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-display font-semibold">{overall.title(health.attention.length)}</p>
        {health.attention.map((item) => (
          <p key={item} className="t-meta font-display leading-relaxed">{item}</p>
        ))}
      </div>
    </NoticeBanner>
  );
};

const HealthSkeleton = () => (
  <div className="flex flex-col gap-6">
    <Skeleton className="min-h-16 w-full rounded-2xl" />
    <div className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="min-h-28 rounded-2xl" />)}
    </div>
    <Skeleton className="min-h-40 w-full rounded-2xl" />
  </div>
);

const Tiles = ({ health }: { health: SystemHealth }) => {
  const { database, cache, alerts, disk, growth, responses, approvals, backups } = health;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Tile icon={Server} title="Server" level="ok">
        <Stat value={uptime(health.server.uptimeSeconds)} label="since last restart" />
        <p>{health.server.memoryMb} MB memory · Node {health.server.nodeVersion.replace('v', '')} · {health.server.environment}</p>
      </Tile>
      <Tile icon={Database} title="Database" level={database.level}>
        {database.level === 'down' ? (
          <p className="text-danger">{database.error ?? 'Not responding.'}</p>
        ) : (
          <>
            <Stat value={`${database.latencyMs} ms`} label="to answer" />
            <p>MySQL {database.version} · {database.totalSizeMb} MB · {database.migrations ?? '?'} updates applied</p>
          </>
        )}
      </Tile>
      <Tile icon={Layers} title="Cache" level={cache.level}>
        <p>{cache.status === 'ok' ? 'Redis is connected. Repeated lookups are served from memory.' : 'Redis is not connected. Everything still works, but lookups hit the database each time.'}</p>
      </Tile>
      <Tile icon={BellRing} title="Phone alerts" level={alerts.level}>
        {alerts.configured ? (
          <>
            <Stat value={`${alerts.withAlerts} of ${alerts.activeUsers}`} label="people have alerts on" />
            <p>{plural(alerts.devices, 'device', 'devices')} registered. People without alerts miss reminders when the app is closed.</p>
          </>
        ) : (
          <p>Alerts are not set up on the server yet, so nobody can turn them on. Add the web-push keys and restart.</p>
        )}
      </Tile>
      <Tile icon={HardDriveDownload} title="Disk space" level={disk.known ? disk.level : 'warn'}>
        {disk.known ? (
          <>
            <Stat value={`${disk.usedPercent}%`} label={`full, ${disk.freeGb} GB free of ${disk.totalGb} GB`} />
            <p>{disk.uploads.measuring ? 'Measuring the uploads folder.' : `Uploads folder: ${formatMb(disk.uploads.sizeMb)} in ${disk.uploads.files.toLocaleString()} files.`}</p>
          </>
        ) : (
          <p>The server did not report its disk space.</p>
        )}
      </Tile>
      <Tile icon={TrendingUp} title="Data growth" level="ok">
        {growth.known ? (
          <>
            <Stat value={`+${growth.rowsPerDay.toLocaleString()}`} label="rows a day" />
            <p>{growth.totalRows.toLocaleString()} rows now. Measured over the last {plural(growth.days, 'day', 'days')} of backups.</p>
          </>
        ) : (
          <p>Needs two nightly full backups at least a day apart to show growth.</p>
        )}
      </Tile>
      <Tile icon={Gauge} title="Response time" level={responses.known ? responses.level : 'ok'}>
        {responses.known ? (
          <>
            <Stat value={`${responses.avgMs} ms`} label="average, last hour" />
            <p>{responses.p95Ms === null ? 'Some requests take over 3 seconds.' : `95% of requests answered in under ${formatMs(responses.p95Ms)}.`}</p>
            <p>{responses.requests.toLocaleString()} requests, {responses.slow} slower than 1 s, {plural(responses.serverErrors, 'server error', 'server errors')}.</p>
          </>
        ) : (
          <p>No traffic recorded in the last hour yet. It fills in as people use the app.</p>
        )}
      </Tile>
      <Tile icon={ShieldQuestion} title="Approval queue" level={approvals.level}>
        <Stat value={`${approvals.pcCount}`} label={`waiting for PC${approvals.pcCount ? `, oldest ${approvals.pcOldestHours} h` : ''}`} />
        <p>{approvals.headCount} waiting for a department head{approvals.headCount ? `, oldest ${approvals.headOldestHours} h` : ''}.</p>
      </Tile>
      <Tile icon={HardDrive} title="Data backups" level={backups.level}>
        {backups.latestAt ? (
          <>
            <Stat value={timeAgo(backups.latestAt)} label="newest backup" />
            <p>{backups.count} saved on the server. {backups.offsite ? 'A copy also goes to S3.' : 'No S3 copy is set up, so these only exist on this server.'}</p>
            <p>Each night saves a full copy of the whole database plus a snapshot of ticket, delegation and checklist data.</p>
            <p>{photoSyncText(health)}</p>
          </>
        ) : (
          <p>No backup found on the server. Run a backup before any large clean-up, and keep one with your hosting provider as well.</p>
        )}
      </Tile>
    </div>
  );
};

const PeopleWithoutAlerts = ({ alerts }: { alerts: SystemHealth['alerts'] }) => {
  const [showAll, setShowAll] = useState(false);
  const missing = alerts.withoutAlerts;
  const shown = showAll ? missing : missing.slice(0, MISSING_PREVIEW);
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle title="People without alerts">
        <IconChip icon={BellRing} tone="bg-warning" label={`${alerts.withoutCount}`} labelClassName="tabular-nums" />
      </SectionTitle>
      <p className="t-meta font-display text-text-muted">Ask them to open KaryaOS, tap Turn on on the home page, and allow notifications. On iPhone, add it to the Home Screen first.</p>
      <ul className={LIST_CLASS}>
        {shown.map((person) => (
          <li key={person.id} className="flex min-h-11 items-center justify-between gap-3 px-4 py-2">
            <span className="min-w-0 truncate t-card font-display font-semibold text-text">{person.name}</span>
            <RoleChip role={person.role as Role} />
          </li>
        ))}
      </ul>
      {missing.length > MISSING_PREVIEW && (
        <Button variant="outline" size="sm" className="self-start pointer-coarse:h-11" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Show fewer' : `Show all ${missing.length}`}
        </Button>
      )}
    </section>
  );
};

const BackgroundJobs = ({ jobs }: { jobs: HealthJob[] }) => (
  <section className="flex flex-col gap-3">
    <SectionTitle title="Background jobs">
      <LevelChip level={worstJobLevel(jobs)} label={plural(jobs.length, 'job', 'jobs')} />
    </SectionTitle>
    {jobs.length === 0 ? (
      <p className="t-meta font-display text-text-muted">No background jobs are registered on this server.</p>
    ) : (
      <ul className={LIST_CLASS}>
        {jobs.map((job) => <JobRow key={job.name} job={job} />)}
      </ul>
    )}
  </section>
);

const BiggestTables = ({ tables }: { tables: SystemHealth['database']['biggestTables'] }) => {
  const biggestMb = tables[0]?.sizeMb || 1;
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle title="Where the data lives" />
      <ul className={cn(PANEL_CLASS, 'flex flex-col gap-3 p-4')}>
        {tables.map((t) => (
          <li key={t.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 t-meta font-display sm:grid-cols-[minmax(0,10rem)_1fr_auto]">
            <span className="truncate text-text-secondary" title={t.name}>{t.name}</span>
            <span className="col-span-2 row-start-2 h-2 overflow-hidden rounded-full bg-surface-hover sm:col-span-1 sm:col-start-2 sm:row-start-1">
              <span className="block h-full rounded-full bg-primary-500" style={{ width: `${Math.max(3, (t.sizeMb / biggestMb) * 100)}%` }} />
            </span>
            <span className="tabular-nums text-text-muted">{t.sizeMb} MB · {t.rows.toLocaleString()} rows</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

const RecentErrors = ({ errors }: { errors: SystemHealth['errors'] }) => (
  <section className="flex flex-col gap-3">
    <SectionTitle title="Recent server errors">
      {errors.length
        ? <IconChip icon={TriangleAlert} tone="bg-danger" label={`${errors.length} since restart`} />
        : <IconChip icon={CheckCircle2} tone="bg-success" label="None" />}
    </SectionTitle>
    {errors.length === 0 ? (
      <p className="t-meta font-display text-text-muted">No unexpected errors since the server last restarted.</p>
    ) : (
      <ul className={LIST_CLASS}>
        {errors.map((e, i) => (
          <li key={`${e.at}-${i}`} className="flex flex-col gap-1 p-4">
            <p className="flex items-center gap-2 break-all t-meta font-display font-semibold text-text">
              <IconChip icon={false} label={e.method} className="shrink-0 pl-2.5" />
              {e.path}
            </p>
            <p className="break-words t-meta font-display text-danger">{e.message}</p>
            <p className="t-meta font-display text-text-muted">{timeAgo(e.at)}</p>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export const SystemHealthPage = () => {
  const { data: health, isPending, isError, isFetching, refetch, dataUpdatedAt } = useSystemHealthQuery();

  return (
    <div className="flex w-full flex-col gap-6 pt-2.5">
      <PageHeader
        icon={HeartPulse}
        title="System Health"
        subtitle={dataUpdatedAt ? `Checked ${timeAgo(new Date(dataUpdatedAt).toISOString())}. Refreshes every 30 seconds.` : 'Checking now.'}
        actions={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="pointer-coarse:h-11">
            <RefreshCw size={14} className={cn(isFetching && 'animate-spin')} aria-hidden />
            Check now
          </Button>
        }
      />

      {isError && (
        <InlineError
          message="We couldn't reach the server to check. If this page won't load, the server itself may be down."
          onRetry={() => refetch()}
        />
      )}

      {isPending && <HealthSkeleton />}

      {health && (
        <>
          <OverallBanner health={health} />
          <Tiles health={health} />
          {health.alerts.configured && health.alerts.withoutCount > 0 && <PeopleWithoutAlerts alerts={health.alerts} />}
          <BackgroundJobs jobs={health.jobs} />
          {health.database.biggestTables.length > 0 && <BiggestTables tables={health.database.biggestTables} />}
          <RecentErrors errors={health.errors} />
        </>
      )}

      <p className="t-meta text-text-muted">
        Scores that don&apos;t add up between pages?{' '}
        <Link viewTransition to="/admin/data-check" className="font-display font-semibold text-text underline-offset-2 hover:underline relative pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1.5 pointer-coarse:after:-inset-y-3.5">Open data check</Link>
      </p>
    </div>
  );
};
