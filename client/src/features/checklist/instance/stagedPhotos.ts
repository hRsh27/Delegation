import { useCallback, useEffect, useRef, useState } from 'react';

export interface StagedPhoto {
  file:    File;
  url:     string;
  sending: boolean;
}

export interface PhotoBatch {
  batch: File[];
  next:  number;
}

export const takeStagedBatch = (entries: Map<File, StagedPhoto>, files: File[], from: number, size: number): PhotoBatch => {
  const batch: File[] = [];
  let i = from;
  for (; i < files.length && batch.length < size; i++) {
    const entry = entries.get(files[i]);
    if (!entry) continue;
    entry.sending = true;
    batch.push(entry.file);
  }
  return { batch, next: i };
};

export const useStagedPhotos = () => {
  const entries = useRef(new Map<File, StagedPhoto>());
  const [list, setList] = useState<StagedPhoto[]>([]);

  const publish = useCallback(() => setList(Array.from(entries.current.values())), []);

  const stage = useCallback((files: File[]) => {
    for (const file of files) entries.current.set(file, { file, url: URL.createObjectURL(file), sending: false });
    publish();
  }, [publish]);

  const remove = useCallback((file: File) => {
    const entry = entries.current.get(file);
    if (!entry || entry.sending) return;
    URL.revokeObjectURL(entry.url);
    entries.current.delete(file);
    publish();
  }, [publish]);

  const takeBatch = useCallback((files: File[], from: number, size: number): PhotoBatch => {
    const taken = takeStagedBatch(entries.current, files, from, size);
    if (taken.batch.length) publish();
    return taken;
  }, [publish]);

  const clear = useCallback(() => {
    for (const entry of entries.current.values()) URL.revokeObjectURL(entry.url);
    entries.current.clear();
    publish();
  }, [publish]);

  useEffect(() => {
    const map = entries.current;
    return () => {
      for (const entry of map.values()) URL.revokeObjectURL(entry.url);
      map.clear();
    };
  }, []);

  return { list, stage, remove, takeBatch, clear };
};
