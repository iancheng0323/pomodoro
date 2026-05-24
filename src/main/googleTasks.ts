import { OAuth2Client } from 'google-auth-library'
import { google } from 'googleapis'
import { GoogleTask, TaskList } from '../shared/types'

export async function fetchTaskLists(auth: OAuth2Client): Promise<TaskList[]> {
  const tasks = google.tasks({ version: 'v1', auth })
  const res = await tasks.tasklists.list({ maxResults: 50 })
  return (res.data.items ?? [])
    .filter((l) => l.id && l.title)
    .map((l) => ({ id: l.id!, title: l.title! }))
}

export async function listTasks(
  auth: OAuth2Client,
  lists: TaskList[]   // pass full TaskList objects so we have titles without extra calls
): Promise<GoogleTask[]> {
  const tasks = google.tasks({ version: 'v1', auth })
  const all: GoogleTask[] = []

  for (const list of lists) {
    try {
      const res = await tasks.tasks.list({
        tasklist: list.id,
        showCompleted: false,
        showHidden: false,
        maxResults: 100,
      })
      for (const item of res.data.items ?? []) {
        if (item.status === 'completed' || !item.id || !item.title) continue
        all.push({
          id: item.id,
          title: item.title,
          notes: item.notes ?? undefined,
          status: 'needsAction',
          due: item.due ?? undefined,
          taskListId: list.id,
          taskListTitle: list.title,
        })
      }
    } catch (err) {
      console.error(`[tasks] failed to fetch list "${list.title}" (${list.id}):`, err)
    }
  }

  return all
}

export async function markTaskComplete(
  auth: OAuth2Client,
  taskListId: string,
  taskId: string
): Promise<void> {
  const tasks = google.tasks({ version: 'v1', auth })
  await tasks.tasks.patch({
    tasklist: taskListId,
    task: taskId,
    requestBody: { status: 'completed' },
  })
}
