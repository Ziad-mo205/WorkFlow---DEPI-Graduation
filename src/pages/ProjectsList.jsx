import { useState } from "react";
import ProjectsToolbar from "../components/projects/ProjectsToolbar";
import ProjectCard from "../components/projects/ProjectCard";
import CreateProjectModal from "../components/projects/CreateProjectModal";
import { useAuth } from "../context/AuthContext";

const emptyBox =
  "mt-6 rounded-xl border border-dashed border-gray-300 bg-base-100 py-20 text-center";

const ProjectsList = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [projects, setProjects] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const canManage = user.role !== "Employee";
  const visibleProjects = canManage
    ? projects
    : projects.filter((project) => project.members?.includes(user.name));

  const handleAddProject = (newProject) =>
    setProjects([...projects, newProject]);
  const handleDeleteProject = (id) =>
    setProjects(projects.filter((project) => project.id !== id));

  const filteredProjects = visibleProjects.filter((project) => {
    const matchesSearch = project.name
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesFilter =
      activeFilter === "All" || project.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div>
      <ProjectsToolbar
        search={search}
        onSearchChange={setSearch}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        onCreateClick={() => setIsModalOpen(true)}
        canManage={canManage}
      />

      {visibleProjects.length === 0 ? (
        <div className={emptyBox}>
          <h3 className="text-lg font-semibold text-gray-800">
            No projects yet
          </h3>
          <p className="mt-2 text-gray-500">
            {canManage
              ? 'Click "Create Project" to add your first project.'
              : "You aren’t a member of any project yet."}
          </p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className={emptyBox}>
          <h3 className="text-lg font-semibold text-gray-800">
            No matching projects
          </h3>
          <p className="mt-2 text-gray-500">
            Try a different search or filter.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onDelete={canManage ? handleDeleteProject : undefined}
            />
          ))}
        </div>
      )}

      {isModalOpen && (
        <CreateProjectModal
          onClose={() => setIsModalOpen(false)}
          onSave={handleAddProject}
        />
      )}
    </div>
  );
};

export default ProjectsList;
