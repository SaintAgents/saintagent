import React from 'react';
import LedgerEditor from '@/components/treasury/LedgerEditor';

const fields = [
  { key: 'code', label: 'Account code', required: true, maxLength: 40 },
  { key: 'name', label: 'Account name', required: true, maxLength: 120 },
  { key: 'account_group', label: 'Account group', required: true, options: ['Revenue / Support', 'Operating Expense', 'Program Expense', 'Reserve / Other'] },
  { key: 'normal_balance', label: 'Normal balance', required: true, options: ['Credit', 'Debit'] },
  { key: 'notes', label: 'Reporting note', multiline: true, maxLength: 1000 },
];

export default function TeamLedgerAccountEditor({ record, team, onClose }) {
  return <LedgerEditor title={record.id ? 'Edit account' : 'Add account'} description="Use accounts to categorize the money coming in and going out." fields={fields} record={record} entity={team.accounts} refreshKey={team.queryKey} onClose={onClose} />;
}