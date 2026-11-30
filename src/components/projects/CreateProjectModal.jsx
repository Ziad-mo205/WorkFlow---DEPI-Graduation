import { useState } from "react";
import { FiX } from "react-icons/fi";
import { FormModal } from "../ui/Modal";
import { DateField, SelectField, TextAreaField, TextField } from "../ui/fields";
import useForm from "../../hooks/useForm";
import { formatShortDate, todayISO } from "../../utils/dateText";
import { createId } from "../../utils/id";
import {
  minLength,
  notBefore,
  notPast,
  required,
} from "../../utils/validation";

const teamMembers = [
  { name: "Sara Mostafa", initials: "SM", color: "bg-indigo-500" },
  { name: "Omar Khaled", initials: "OK", color: "bg-sky-500" },
  { name: "Ahmed Youssef", initials: "AY", color: "bg-emerald-500" },
  { name: "Mona Adel", initials: "MA", color: "bg-pink-500" },
  { name: "Laila Tarek", initials: "LT", color: "bg-violet-500" },
  { name: "Khaled Hany", initials: "KH", color: "bg-indigo-600" },
];

const notPastWithoutStart = (v, values) =>
  values.startDate ? "" : notPast("Due date can’t be in the past.")(v);

const schema = {
  name: [
    required("Give your project a name."),
    minLength(3, "Project name must be at least 3 characters."),
  ],
  manager: [required("Choose a project manager.")],
  dueDate: [
    required("Pick a due date."),
    notBefore("startDate", "Due date can’t be before the start date."),
    notPastWithoutStart,
  ],
};

function MemberAvatar({ member }) {
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${member.color}`}
    >
      {member.initials}
    </span>
  );
}

function CreateProjectModal({ onClose, onSave }) {
  const [members, setMembers] = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const form = useForm({
    initialValues: {
      name: "",
      manager: "Omar Khaled",
      startDate: "",
      dueDate: "",
      status: "Active",
      priority: "Medium",
      description: "",
    },
    schema,
  });

  const selected = teamMembers.filter((m) => members.includes(m.name));
  const available = teamMembers.filter((m) => !members.includes(m.name));

  const submit = form.handleSubmit((v) => {
    onSave?.({
      id: createId(),
      name: v.name.trim(),
      description: v.description.trim(),
      status: v.status,
      priority: v.priority,
      manager: v.manager,
      progress: 0,
      startDate: formatShortDate(v.startDate),
      dueDate: formatShortDate(v.dueDate),
      members: [...new Set([v.manager, ...members])],
    });
    onClose();
  });

  return (
    <FormModal
      title="Create new project"
      description="Fill in the details below. You can edit them later."
      size="lg"
      onClose={onClose}
      onSubmit={submit}
      submitLabel="Create Project"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Project name"
          required
          placeholder="e.g. Mobile App v2"
          {...form.field("name")}
        />
        <SelectField
          label="Project manager"
          required
          options={teamMembers.map((m) => m.name)}
          {...form.field("manager")}
        />
        <DateField label="Start date" {...form.field("startDate")} />
        <DateField
          label="Due date"
          required
          min={form.values.startDate || todayISO()}
          {...form.field("dueDate")}
        />
        <SelectField
          label="Status"
          options={["Active", "On Hold", "Completed"]}
          {...form.field("status")}
        />
        <SelectField
          label="Priority"
          options={["Low", "Medium", "High", "Urgent"]}
          {...form.field("priority")}
        />
        <TextAreaField
          className="sm:col-span-2"
          label="Description"
          placeholder="What is this project about?"
          {...form.field("description")}
        />
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-semibold text-gray-900">
          Team members
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {selected.map((member) => (
            <span
              key={member.name}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-base-100 py-1 pl-1.5 pr-2.5 text-sm text-gray-800"
            >
              <MemberAvatar member={member} />
              {member.name}
              <button
                type="button"
                aria-label={`Remove ${member.name}`}
                onClick={() =>
                  setMembers((prev) => prev.filter((n) => n !== member.name))
                }
                className="cursor-pointer text-gray-500 transition-colors hover:text-red-500"
              >
                <FiX size={14} strokeWidth={3} />
              </button>
            </span>
          ))}

          {available.length > 0 && (
            <button
              type="button"
              aria-expanded={showPicker}
              onClick={() => setShowPicker((prev) => !prev)}
              className="cursor-pointer rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-sm font-medium text-brand-fg transition-colors hover:border-brand hover:bg-brand-soft-hover active:bg-brand-soft-hover"
            >
              + Add member
            </button>
          )}
        </div>

        {showPicker && available.length > 0 && (
          <ul className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-gray-200 bg-base-100 p-1">
            {available.map((member) => (
              <li key={member.name}>
                <button
                  type="button"
                  onClick={() => {
                    setMembers((prev) => [...prev, member.name]);
                    setShowPicker(false);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-gray-900 transition-colors hover:bg-brand-soft hover:text-brand-fg"
                >
                  <MemberAvatar member={member} />
                  {member.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FormModal>
  );
}

export default CreateProjectModal;
