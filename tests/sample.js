// The prototype's sample data, used to check the figures in the spec.
const e = (id, kind, amount, note, date) => ({ id, kind, amount, note, date: '2026-12-' + date });
const people = [
  ['Bilal Ahmed', e(11, 'gave', 10000, 'Cash for bike repair', '12'), e(12, 'gave', 6500, 'Mobile installment', '20'), e(13, 'took', 2000, 'Returned some cash', '26')],
  ['Rashid Milk Shop', e(21, 'took', 4200, 'Milk for December', '30')],
  ['Hamza Shaikh', e(31, 'gave', 25000, 'Laptop, half payment', '05'), e(32, 'took', 10000, 'First return', '24')],
  ['Al Noor General Store', e(41, 'took', 9650, 'Groceries on credit', '22'), e(42, 'gave', 5000, 'Part payment', '29')],
  ['Sana Khan', e(51, 'gave', 8000, 'Course fee', '10'), e(52, 'took', 3000, 'Bank transfer', '18')],
  ['Zain Malik', e(61, 'gave', 1500, 'Dinner share', '08'), e(62, 'took', 1500, 'Paid back', '15')],
].map(([name, ...entries], i) => ({ id: i + 1, name, phone: '', entries }));
const spends = [
  ['Food', 650, 'Lunch with friends', '12-30'], ['Transport', 400, 'Bus and rickshaw', '12-30'], ['Mobile', 1500, 'Monthly data package', '12-28'],
  ['Shopping', 3800, 'Winter jacket', '12-27'], ['Bills', 6200, 'Electricity, my share', '12-24'], ['Food', 1850, 'Family dinner', '12-21'],
  ['Study', 2400, 'Printing and books', '12-18'], ['Transport', 3000, 'Petrol', '12-12'], ['Health', 900, 'Medicine', '12-06'], ['Food', 2100, 'Groceries', '12-03'],
  ['Mobile', 1500, 'Monthly data package', '11-28'], ['Bills', 5800, 'Electricity, my share', '11-24'], ['Food', 3900, 'Groceries', '11-22'],
  ['Transport', 3200, 'Petrol', '11-15'], ['Shopping', 5600, 'Shoes', '11-10'], ['Study', 4200, 'Course books', '11-04'],
].map(([cat, amount, note, d], i) => ({ id: 150 - i, cat, amount, note, date: '2026-' + d }));
module.exports = { people, spends, next: 200 };
