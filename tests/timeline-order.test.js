const test = require('node:test');
const assert = require('node:assert/strict');

const orderPromise = import('../public/js/timeline-order.mjs');

test('时间轴条目按实际时间倒序，而不是按月份字符串排序', async () => {
  const { sortTimelineItems, groupTimelineByMonth } = await orderPromise;
  const input = [
    { id: 'aug', date: '2026-08-31T12:00:00.000Z' },
    { id: 'oct', date: '2026-10-02T12:00:00.000Z' },
    { id: 'sep', date: '2026-09-30T12:00:00.000Z' },
    { id: 'sep-late', date: '2026-09-30T18:00:00.000Z' }
  ];

  const sorted = sortTimelineItems(input);
  assert.deepEqual(sorted.map((item) => item.id), ['oct', 'sep-late', 'sep', 'aug']);
  assert.deepEqual(groupTimelineByMonth(sorted).map((group) => group.label), ['2026年10月', '2026年9月', '2026年8月']);
});

test('同月条目保持时间倒序，无效时间排到最后', async () => {
  const { sortTimelineItems, groupTimelineByMonth } = await orderPromise;
  const sorted = sortTimelineItems([
    { id: 'invalid', date: 'not-a-date' },
    { id: 'early', date: '2026-10-01T08:00:00.000Z' },
    { id: 'late', date: '2026-10-01T20:00:00.000Z' }
  ]);

  assert.deepEqual(sorted.map((item) => item.id), ['late', 'early', 'invalid']);
  const groups = groupTimelineByMonth(sorted);
  assert.equal(groups[0].label, '2026年10月');
  assert.deepEqual(groups[0].items.map((item) => item.id), ['late', 'early']);
  assert.equal(groups[1].label, '时间未知');
});

test('相册按配置排序，计数区分文字、已分组和未分组媒体', async () => {
  const { albumGroups } = await orderPromise;
  const albums = [{ id: 'b', name: '空相册' }, { id: 'a', name: '旅行' }];
  const memories = [{ albumId: 'a', id: 'first' }, { albumId: 'a' }, { albumId: null }];
  const groups = albumGroups(albums, memories, 2);
  assert.deepEqual([...groups.keys()], ['all', 'b', 'a', 'none']);
  assert.deepEqual([...groups.values()].map(group => group.count), [5, 0, 2, 1]);
  assert.equal(groups.get('a').cover.id, 'first');
  assert.equal(groups.get('b').cover, undefined);
});

test('空档案也提供全部和未分组两个选项', async () => {
  const { albumGroups } = await orderPromise;
  const groups = albumGroups([], [], 0);
  assert.deepEqual([...groups.keys()], ['all', 'none']);
  assert.equal(groups.get('all').count, 0);
});
