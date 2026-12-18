import { addLocalDays } from '../domain/localDay.js';

export const DEMO_EMAIL = 'demo@tasks.example';
export const DEMO_PASSWORD = 'demo-tasks';

const SAMPLE_TASK_DEFINITIONS = Object.freeze([
  Object.freeze({
    id: 'sample-supplies',
    title: 'Review supply order',
    description: 'Compare the sample stock list with the draft order.',
    priority: 'High',
    status: 'Pending',
    dueOffset: -2,
  }),
  Object.freeze({
    id: 'sample-checklist',
    title: 'Update shop checklist',
    description: 'Add a reminder to check the display before opening.',
    priority: 'Medium',
    status: 'Pending',
    dueOffset: 0,
  }),
  Object.freeze({
    id: 'sample-receipts',
    title: 'Organize sample receipts',
    description: 'Group the demo receipts by week.',
    priority: 'Low',
    status: 'Completed',
    dueOffset: -3,
  }),
  Object.freeze({
    id: 'sample-labels',
    title: 'Draft shelf labels',
    description: 'Write short labels for the sample products.',
    priority: 'Low',
    status: 'Pending',
    dueOffset: null,
  }),
]);

const materializeDefinition = (definition, due) => ({
  id: definition.id,
  title: definition.title,
  description: definition.description,
  priority: definition.priority,
  status: definition.status,
  due,
});

export function createDemoTasks(today) {
  return SAMPLE_TASK_DEFINITIONS.map((definition) => {
    const dueDate = definition.dueOffset === null
      ? ''
      : addLocalDays(today, definition.dueOffset);

    if (dueDate !== '' && !dueDate.ok) {
      return materializeDefinition(definition, '');
    }

    return materializeDefinition(definition, dueDate === '' ? '' : dueDate.date);
  });
}
