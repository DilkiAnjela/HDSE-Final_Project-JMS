const test = require('node:test');
const assert = require('node:assert');
const { createStaffSchema } = require('../src/validators/staffValidator');
const { createUserAccountSchema } = require('../src/validators/userAccountValidator');

test('Staff and Account Validator Tests', async (t) => {
  await t.test('createStaffSchema validates staff fields', () => {
    const validStaff = {
      staff_number: 'STF-1001',
      full_name: 'Sunil Perera',
      NIC: '198812345678',
      date_of_birth: '1988-05-12',
      gender: 'MALE',
      designation: 'Senior Prison Officer',
      department: 'Operations',
      phone: '0771234567',
      email: 'sunil@prison.gov.lk',
      date_joined: '2015-02-01',
      status: 'ACTIVE',
      createAccount: false
    };

    const res = createStaffSchema.safeParse(validStaff);
    assert.strictEqual(res.success, true);
  });

  await t.test('createStaffSchema requires username and role when createAccount is true', () => {
    const invalidWithAccount = {
      staff_number: 'STF-1002',
      full_name: 'Nimal Silva',
      NIC: '199012345678',
      date_of_birth: '1990-01-01',
      gender: 'MALE',
      designation: 'Officer',
      department: 'Security',
      date_joined: '2020-01-01',
      status: 'ACTIVE',
      createAccount: true
      // Missing username and role
    };

    const res = createStaffSchema.safeParse(invalidWithAccount);
    assert.strictEqual(res.success, false);
  });

  await t.test('createUserAccountSchema validates role and staffId', () => {
    const validAccount = {
      staffId: 'STF001',
      username: 'nimal_officer',
      role: 'PRISON_OFFICER'
    };
    assert.strictEqual(createUserAccountSchema.safeParse(validAccount).success, true);

    const invalidRole = {
      staffId: 'STF001',
      username: 'nimal_officer',
      role: 'INVALID_SUPER_ROLE'
    };
    assert.strictEqual(createUserAccountSchema.safeParse(invalidRole).success, false);
  });
});
