export type Task = {
  id: string;
  meetingId: string;
  runId?: string;
  segmentId?: string;
  title: string;
  assignee: string;
  dueDate: string;
  status: string;
  assignmentState: string;
};

export type Question = {
  id: string;
  meetingId: string;
  runId?: string;
  segmentId?: string;
  text: string;
  status: string;
};

export function getFollowup(
  tasks: readonly Task[],
  questions: readonly Question[],
  asOfDate: string,
) {
  // asOfDate — календарная дата команды в формате YYYY-MM-DD.
  const end = new Date(`${asOfDate}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  const lastDay = end.toISOString().slice(0, 10);

  const active = tasks.filter(
    (task) => /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)
      && task.assignmentState === 'accepted'
      && (task.status === 'todo' || task.status === 'in_progress'),
  );

  return {
    overdue: active.filter((task) => task.dueDate < asOfDate),
    upcoming: active.filter(
      (task) => task.dueDate >= asOfDate && task.dueDate <= lastDay,
    ),
    openQuestions: questions.filter((question) => question.status === 'open'),
  };
}
