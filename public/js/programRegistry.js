let keysGenerated = false;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("generateBtn").addEventListener("click", previewKeys);

  document.getElementById("createProgramForm").addEventListener("submit", createProgram);

  document.getElementById("programTable").addEventListener("click", tableActions);

  loadPrograms();
});

function previewKeys() {
  const programCode = "PROG_" + crypto.randomUUID().replace(/-/g, "").substring(0, 16);

  const apiToken = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");

  const secretKey =
    crypto.randomUUID().replace(/-/g, "") +
    crypto.randomUUID().replace(/-/g, "") +
    crypto.randomUUID().replace(/-/g, "");

  document.getElementById("program_code_input").value = programCode;
  document.getElementById("api_token_input").value = apiToken;
  document.getElementById("secret_key_input").value = secretKey;

  keysGenerated = true;
}

async function createProgram(e) {
  e.preventDefault();

  if (!keysGenerated) {
    alert("Generate keys first");
    return;
  }

  const formData = new FormData(e.target);
  const payload = Object.fromEntries(formData.entries());

  const res = await fetch("/admin/programs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const result = await res.json();

  if (!result.success) {
    alert(result.message);
    return;
  }

  alert("Program created");

  e.target.reset();
  keysGenerated = false;

  loadPrograms();
}

async function loadPrograms() {
  const res = await fetch("/admin/programs");
  const result = await res.json();

  const table = document.getElementById("programTable");
  table.innerHTML = "";

  if (!result.success) return;

  result.data.forEach((program) => {
    const row = document.createElement("tr");

    row.innerHTML = `
<td class="px-4 py-3 font-medium">${program.program_code}</td>

<td class="px-4 py-3">${program.db_name}</td>

<td class="px-4 py-3">${program.db_host}</td>

<td class="px-4 py-3 text-xs break-all">

${program.api_token}
<button
  data-action="copy"
  data-value="${program.api_token}"
  class="
    ml-2 px-2 py-1 rounded text-xs
    bg-gray-200 hover:bg-gray-300
    dark:bg-gray-700 dark:hover:bg-gray-600
    text-gray-800 dark:text-gray-100
    transition-colors
  ">
  Copy
</button>

</td>

<td class="px-4 py-3 text-xs break-all">

${program.secret_key}

<button
  data-action="copy"
  data-value="${program.secret_key}"
  class="
    ml-2 px-2 py-1 rounded text-xs
    bg-gray-200 hover:bg-gray-300
    dark:bg-gray-700 dark:hover:bg-gray-600
    text-gray-800 dark:text-gray-100
    transition-colors
  ">
  Copy
</button>

</td>

<td class="px-4 py-3 text-center">

<span class="${program.is_active ? "text-green-600" : "text-red-600"} font-semibold">

${program.is_active ? "Active" : "Inactive"}

</span>

</td>

<td class="px-4 py-3 text-center space-x-1">

<button
data-action="toggle"
data-code="${program.program_code}"
data-active="${program.is_active}"
class="bg-yellow-500 hover:bg-yellow-600 text-white px-2 py-1 rounded text-xs">

${program.is_active ? "Disable" : "Enable"}

</button>

<button
data-action="token"
data-code="${program.program_code}"
class="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs">

Token

</button>

<button
data-action="secret"
data-code="${program.program_code}"
class="bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded text-xs">

Secret

</button>

<button
data-action="delete"
data-code="${program.program_code}"
class="bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded text-xs">

Delete

</button>

</td>
`;

    table.appendChild(row);
  });
}

async function tableActions(e) {
  const btn = e.target.closest("button");

  if (!btn) return;

  const action = btn.dataset.action;

  if (action === "copy") {
    navigator.clipboard.writeText(btn.dataset.value);
    alert("Copied");
  }

  if (action === "toggle") {
    const code = btn.dataset.code;

    const active = btn.dataset.active === "true" || btn.dataset.active === "1";

    const res = await fetch(`/admin/programs/${code}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        is_active: !active,
      }),
    });

    const result = await res.json();

    console.log("STATUS UPDATE RESPONSE:", result);

    loadPrograms();
  }

  if (action === "token") {
    const code = btn.dataset.code;

    const res = await fetch(`/admin/programs/${code}/token`, {
      method: "PATCH",
    });

    const result = await res.json();

    alert("New Token:\n\n" + result.data.api_token);

    loadPrograms();
  }

  if (action === "secret") {
    const code = btn.dataset.code;

    const res = await fetch(`/admin/programs/${code}/secret`, {
      method: "PATCH",
    });

    const result = await res.json();

    alert("New Secret:\n\n" + result.data.secret_key);

    loadPrograms();
  }

  if (action === "delete") {
    const code = btn.dataset.code;

    if (!confirm("Delete program?")) return;

    await fetch(`/admin/programs/${code}`, {
      method: "DELETE",
    });

    loadPrograms();
  }
}
