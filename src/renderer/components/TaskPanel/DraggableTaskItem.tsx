import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { GoogleTask } from '../../store/types'
import styles from './TaskPanel.module.css'

interface Props {
  task: GoogleTask
}

export default function DraggableTaskItem({ task }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  })

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${styles.taskItem} ${isDragging ? styles.taskItemDragging : ''}`}
      {...listeners}
      {...attributes}
    >
      <span className={styles.dragHandle}>
        <DragHandleIcon />
      </span>
      <span className={styles.taskTitle}>{task.title}</span>
      {task.taskListTitle && (
        <span className={styles.taskListLabel}>{task.taskListTitle}</span>
      )}
    </div>
  )
}

function DragHandleIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
      <circle cx="4" cy="3" r="1" />
      <circle cx="8" cy="3" r="1" />
      <circle cx="4" cy="6" r="1" />
      <circle cx="8" cy="6" r="1" />
      <circle cx="4" cy="9" r="1" />
      <circle cx="8" cy="9" r="1" />
    </svg>
  )
}
