export type Language = 'EN' | 'VI';

export const dictionaries = {
  EN: {
    title: 'BERP ERP Engine',
    reset: 'Reset',
    toggleLang: 'VI | EN',
    badge: 'Simulation / Educational only',
    warehouse: 'Warehouse',
    mfg: 'Manufacturing / BOM / WIP',
    costing: 'Costing / GL',
    debit: 'Debit',
    credit: 'Credit',
    account: 'Account',
    description: 'Description',
  },
  VI: {
    title: 'Hệ thống Động cơ ERP BERP',
    reset: 'Đặt lại',
    toggleLang: 'VI | EN',
    badge: 'Mô phỏng / Chỉ phục vụ học tập',
    warehouse: 'Kho hàng',
    mfg: 'Sản xuất / Định mức (BOM) / WIP',
    costing: 'Giá thành / Sổ cái GL',
    debit: 'Nợ',
    credit: 'Có',
    account: 'Tài khoản',
    description: 'Diễn giải',
  },
} as const;

export function t(lang: Language, key: keyof typeof dictionaries['EN'] | string, ...args: any[]) {
  const dict = (dictionaries as any)[lang] || dictionaries.EN;
  const val = dict[key] ?? (dictionaries.EN as any)[key] ?? key;
  return typeof val === 'function' ? val(...args) : val;
}
