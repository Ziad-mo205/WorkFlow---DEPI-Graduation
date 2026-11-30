import TaskFormModal from "./TaskFormModal";

const CreateTaskModal = ({ onClose, onSave }) => (
  <TaskFormModal
    title="Create Task"
    submitLabel="Create Task"
    onClose={onClose}
    onSave={(data) => onSave({ id: Date.now(), ...data })}
  />
);

export default CreateTaskModal;
