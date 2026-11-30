import { FormModal } from "../ui/Modal";
import { DateField, SelectField, TextAreaField, TextField } from "../ui/fields";
import useForm from "../../hooks/useForm";
import { todayISO } from "../../utils/dateText";
import { minLength, notPast, required } from "../../utils/validation";

const EditProjectModal = ({ project, onClose, onSave }) => {
  const form = useForm({
    initialValues: {
      name: project.name ?? "",
      description: project.description ?? "",
      status: project.status || "Active",
      manager: project.manager ?? "",
      dueDate: project.dueDate ?? "",
    },
    schema: {
      name: [
        required("Give your project a name."),
        minLength(3, "Project name must be at least 3 characters."),
      ],
      manager: [required("Enter the project manager.")],
      dueDate: [
        required("Pick a due date."),
        notPast("Due date can’t be in the past.", project.dueDate),
      ],
    },
  });

  const submit = form.handleSubmit((values) => {
    onSave({
      ...values,
      name: values.name.trim(),
      manager: values.manager.trim(),
      description: values.description.trim(),
    });
    onClose();
  });

  return (
    <FormModal
      title="Edit Project"
      onClose={onClose}
      onSubmit={submit}
      submitLabel="Save changes"
    >
      <TextField label="Project name" required {...form.field("name")} />
      <TextAreaField label="Description" {...form.field("description")} />
      <SelectField
        label="Status"
        options={["Active", "On Hold", "Completed"]}
        {...form.field("status")}
      />
      <TextField label="Manager" required {...form.field("manager")} />
      <DateField
        label="Due date"
        required
        openUp
        min={todayISO()}
        {...form.field("dueDate")}
      />
    </FormModal>
  );
};

export default EditProjectModal;
