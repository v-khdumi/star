const fold = (expression) =>
  `translate(lower(${expression}), 'ăâîșşțţ', 'aaisstt')`;

function catalogFilters() {
  const clauses = [];
  const values = [];
  return {
    values,
    add(value, predicate) {
      if (typeof value !== 'string' || !value.trim()) return;
      values.push(value.trim());
      clauses.push(predicate(`$${values.length}`));
    },
    get where() {
      return clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    }
  };
}

const contains = (...columns) => (param) =>
  `(${columns.map(column => `strpos(${fold(column)}, ${fold(param)}) > 0`).join(' OR ')})`;
const equals = (column) => (param) => `${fold(column)} = ${fold(param)}`;
const initial = (column) => (param) => equals(`left(ltrim(${column}), 1)`)(param);

module.exports = { catalogFilters, contains, equals, initial };
