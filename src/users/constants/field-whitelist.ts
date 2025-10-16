// Whitelisted fields for projection (Task 3)
export const FIELD_WHITELIST = [
  '_id',
  'name',
  'email',
  'emailLower',
  'age',
  'phone',
  'createdAt',
  'updatedAt',
  'isDeleted',
  'deletedAt',
  'deletedBy',
  'deleteReason',
];

// Basic preset - minimal fields for public view
export const BASIC_FIELDS = {
  name: 1,
  email: 1,
  age: 1,
  createdAt: 1,
};

// Admin preset - includes audit and soft-delete fields
export const ADMIN_FIELDS = {
  name: 1,
  email: 1,
  emailLower: 1,
  age: 1,
  phone: 1,
  createdAt: 1,
  updatedAt: 1,
  isDeleted: 1,
  deletedAt: 1,
  deletedBy: 1,
  deleteReason: 1,
};

// Fields to hide by default
export const DEFAULT_HIDDEN_FIELDS = {
  __v: 0,
  isDeleted: 0,
  deletedAt: 0,
};
