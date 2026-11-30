import TaskFormModal from "./TaskFormModal";

const EditTaskModal = ({ task, onClose, onSave }) => (
  <TaskFormModal
    task={task}
    title="Edit Task"
    submitLabel="Save changes"
    onClose={onClose}
    onSave={(data) => onSave(task.id, data)}
  />
);

export default EditTaskModal;
