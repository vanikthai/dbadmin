document.addEventListener("DOMContentLoaded", () => {
  const dbSelect = document.getElementById("dbname");

  // Modal Drop Table
  const dropModal = document.getElementById("confirmModal");
  const tableInput = document.getElementById("tableName");
  const cancelDropBtn = document.getElementById("cancelBtn");

  // Modal Delete Record
  const deleteModal = document.getElementById("deleteRecordModal");
  const deleteForm = document.getElementById("deleteRecordForm");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

  // Change database
  if (dbSelect) {
    dbSelect.addEventListener("change", () => {
      const db = dbSelect.value;
      console.log("Selected DB:", db);

      if (db) {
        window.location.href = `/admin/tabledesign/${db}`;
      }
    });
  }

  // Drop table buttons
  document.querySelectorAll(".drop-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (tableInput) {
        tableInput.value = btn.dataset.table;
      }

      if (dropModal) {
        dropModal.classList.remove("hidden");
        dropModal.classList.add("flex");
      }
    });
  });

  // Cancel drop modal
  if (cancelDropBtn && dropModal) {
    cancelDropBtn.addEventListener("click", () => {
      dropModal.classList.remove("flex");
      dropModal.classList.add("hidden");
    });
  }

  // Delete record buttons
  document.querySelectorAll(".delete-record-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (deleteForm) {
        deleteForm.action = btn.dataset.action;
      }

      if (deleteModal) {
        deleteModal.classList.remove("hidden");
        deleteModal.classList.add("flex");
      }
    });
  });

  // Cancel delete modal
  if (cancelDeleteBtn && deleteModal) {
    cancelDeleteBtn.addEventListener("click", () => {
      deleteModal.classList.remove("flex");
      deleteModal.classList.add("hidden");
    });
  }
});
