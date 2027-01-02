import type { SheetColumn } from '../../../components/importDialog';
import { csvBlob, downloadBlob, type TableRows } from '../../../lib/exportTable';

export const IMPORT_COLUMNS: readonly SheetColumn[] = [
  { name: 'Name', required: true, help: 'Or use First name and Last name' },
  { name: 'Email', required: true, help: 'Their login' },
  { name: 'Designation', required: false, help: 'What they do, such as Cashier. It never changes their access' },
  { name: 'Employee ID', required: false, help: 'Such as VJS0142. Empty = the next one is given automatically' },
  { name: 'Status', required: false, help: 'Anyone marked Inactive or Left is not picked' },
  { name: 'Access', required: false, help: 'What they can see: User, Agent, Manager, Senior or Approval manager. Empty = User' },
  { name: 'Department', required: false, help: 'Must match an existing department. Or choose it in a later step' },
  { name: 'Store', required: false, help: 'You match it to your stores in the next step' },
  { name: 'Phone', required: false, help: '10 to 15 digits' },
  { name: 'Gender', required: false, help: 'Female or Male' },
];

const SHEET_HEAD = ['Employee ID', 'Name', 'Email', 'Designation', 'Access', 'Department', 'Store', 'Phone', 'Gender'];

export const downloadPeopleSheet = (rows: TableRows, fileName: string) => downloadBlob(csvBlob([SHEET_HEAD, ...rows]), fileName);

export const downloadTemplate = () =>
  downloadPeopleSheet([
    ['VJS0101', 'Asha Verma', 'asha@example.com', 'Sales Assistant', 'User', 'Sales', 'Solan', '9876543210', 'Female'],
    ['', 'Ravi Kumar', 'ravi@example.com', 'Accountant', 'Manager', 'Accounts', 'Rohru', '', 'Male'],
  ], 'people-import-template.csv');
