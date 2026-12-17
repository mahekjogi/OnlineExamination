
interface Props {
  id: number;
  onDelete: () => void;
}

function DeleteSubject({ id, onDelete }: Props) {

  const token = localStorage.getItem("access_token");

  const handleDelete = async () => {

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this subject?"
    );

    if (!confirmDelete) return;

    const response = await fetch(
      `http://127.0.0.1:5000/api/subjects/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Unable to delete subject");
      return;
    }

    onDelete();
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      className="rounded-lg bg-red-600 px-4 py-2 text-white"
    >
      Delete
    </button>
  );
}

export default DeleteSubject;
