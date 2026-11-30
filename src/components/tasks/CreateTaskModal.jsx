import TaskFormModal from "./TaskFormModal";
import { createId } from "../../utils/id";

const CreateTaskModal = ({ onClose, onSave }) => (
  <TaskFormModal
    title="Create Task"
    submitLabel="Create Task"
    onClose={onClose}
    onSave={(data) => onSave({ id: createId(), ...data })}
  />
);

export default CreateTaskModal;
