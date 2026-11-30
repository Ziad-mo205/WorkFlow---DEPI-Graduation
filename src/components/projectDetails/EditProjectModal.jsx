import { FormModal } from "../ui/Modal";
import { SelectField, TextAreaField, TextField } from "../ui/fields";
import useForm from "../../hooks/useForm";
import { required } from "../../utils/validation";

const schema = {
  name: [required("Give your project a name.")],
  manager: [required("Enter the project manager.")],
  dueDate: [required("Pick a due date.")],
};

const EditProjectModal = ({ project, onClose, onSave }) => {
  const form = useForm({
    initialValues: {
      name: project.name ?? "",
      description: project.description ?? "",
      status: project.status || "Active",
      manager: project.manager ?? "",
      dueDate: project.dueDate ?? "",
    },
    schema,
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
      <TextField
        label="Due date"
        required
        type="date"
        {...form.field("dueDate")}
      />
    </FormModal>
  );
};

export default EditProjectModal;
