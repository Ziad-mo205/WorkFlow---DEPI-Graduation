import TaskFormModal from "../tasks/TaskFormModal";
import { createId } from "../../utils/id";

const AddTaskModal = ({ members = [], onClose, onSave }) => (
  <TaskFormModal
    members={members}
    hideProject
    title="Add Task"
    submitLabel="Add Task"
    onClose={onClose}
    onSave={(data) => onSave({ id: createId(), ...data })}
  />
);

export default AddTaskModal;
