// Vistula Task Manager – frontend for the Supabase REST API

const els = {
  form: document.querySelector("#task-form"),
  formHeading: document.querySelector("#form-heading"),
  title: document.querySelector("#task-title"),
  description: document.querySelector("#task-description"),
  submit: document.querySelector("#task-submit"),
  cancel: document.querySelector("#cancel-edit"),
  list: document.querySelector("#task-list"),
  status: document.querySelector("#status-message"),
  filters: document.querySelectorAll(".filter"),
  counter: document.querySelector("#task-counter"),
};

const state = {
  settings: null,
  tasks: [],
  editId: null,
  filter: "all",
};

function setStatus(message, kind) {
  els.status.textContent = message || "";
  els.status.className = kind || "";
}

// ----- Supabase REST client -----

async function request(method, params, payload) {
  const { supabaseUrl, supabasePublishableKey, tableName } = state.settings;
  const url = supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + tableName + (params || "");

  const res = await fetch(url, {
    method,
    headers: {
      apikey: supabasePublishableKey,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });

  const raw = await res.text();
  const data = raw ? JSON.parse(raw) : null;

  if (!res.ok) {
    const reason = (data && (data.message || data.hint)) || res.statusText;
    throw new Error(`[${res.status}] ${reason}`);
  }
  return data;
}

const Tasks = {
  list: () => request("GET", "?select=*&order=id.desc"),
  get: async (id) => {
    const rows = await request("GET", `?id=eq.${id}&select=*`);
    if (!rows.length) throw new Error(`task #${id} does not exist`);
    return rows[0];
  },
  create: (task) => request("POST", "", task),
  update: (id, changes) => request("PATCH", `?id=eq.${id}`, changes),
  remove: (id) => request("DELETE", `?id=eq.${id}`),
};

// ----- UI -----

function makeButton(cls, label) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = label;
  return b;
}

function draw() {
  els.list.replaceChildren();

  const open = state.tasks.filter((t) => !t.completed).length;
  els.counter.textContent = open;
  els.counter.title = `${open} open task(s)`;

  const visible = state.tasks.filter((t) =>
    state.filter === "all" ? true : state.filter === "done" ? t.completed : !t.completed
  );

  if (!visible.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = state.tasks.length
      ? "Nothing here… 🤷"
      : "Your board is empty — add a note! 🌞";
    els.list.append(li);
    return;
  }

  visible.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.completed ? " is-done" : "");
    li.setAttribute("data-id", task.id);

    const h3 = document.createElement("h3");
    h3.className = "task-title";
    h3.textContent = task.title;

    const desc = document.createElement("p");
    desc.className = "task-description";
    desc.textContent = task.description || "";

    const badge = document.createElement("span");
    badge.className = "task-status";
    badge.textContent = task.completed ? "🎉 done" : "🔸 open";

    const buttons = document.createElement("div");
    buttons.className = "task-buttons";
    buttons.append(
      makeButton("toggle-task", task.completed ? "↺ Reopen" : "✓ Complete"),
      makeButton("edit-task", "✎ Edit"),
      makeButton("delete-task", "✕ Delete")
    );

    li.append(h3, desc, badge, buttons);
    els.list.append(li);
  });
}

async function refresh() {
  try {
    state.tasks = await Tasks.list();
    draw();
  } catch (err) {
    setStatus("Loading tasks failed: " + err.message, "error");
  }
}

function enterEditMode(task) {
  state.editId = task.id;
  els.title.value = task.title;
  els.description.value = task.description || "";
  els.formHeading.textContent = `📝 Edit task #${task.id}`;
  els.submit.textContent = "Save";
  els.cancel.hidden = false;
  els.title.focus();
}

function leaveEditMode() {
  state.editId = null;
  els.form.reset();
  els.formHeading.textContent = "✏️ New task";
  els.submit.textContent = "Create";
  els.cancel.hidden = true;
}

// ----- events -----

els.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = els.title.value.trim();
  const description = els.description.value.trim();

  if (!title) {
    setStatus("Please enter a title.", "error");
    return;
  }

  els.submit.disabled = true;
  try {
    if (state.editId == null) {
      await Tasks.create({ title, description, completed: false });
      setStatus("Task created ✔", "ok");
    } else {
      await Tasks.update(state.editId, { title, description });
      setStatus("Task saved ✔", "ok");
    }
    leaveEditMode();
    await refresh();
  } catch (err) {
    setStatus("Saving failed: " + err.message, "error");
  } finally {
    els.submit.disabled = false;
  }
});

els.cancel.addEventListener("click", () => {
  leaveEditMode();
  setStatus("");
});

els.list.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  const item = e.target.closest(".task-item");
  if (!btn || !item) return;
  const id = Number(item.getAttribute("data-id"));

  try {
    if (btn.matches(".edit-task")) {
      enterEditMode(await Tasks.get(id));
      setStatus("");
    } else if (btn.matches(".toggle-task")) {
      const task = await Tasks.get(id);
      await Tasks.update(id, { completed: !task.completed });
      setStatus(task.completed ? "Task reopened." : "Task completed ✔", "ok");
      await refresh();
    } else if (btn.matches(".delete-task")) {
      if (!window.confirm("Are you sure you want to delete this task?")) return;
      await Tasks.remove(id);
      if (state.editId === id) leaveEditMode();
      setStatus("Task deleted.", "ok");
      await refresh();
    }
  } catch (err) {
    setStatus("Action failed: " + err.message, "error");
  }
});

els.filters.forEach((btn) =>
  btn.addEventListener("click", () => {
    state.filter = btn.dataset.filter;
    els.filters.forEach((b) => b.classList.toggle("active", b === btn));
    draw();
  })
);

// ----- boot -----

(async function start() {
  try {
    const res = await fetch("./config.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    state.settings = await res.json();
  } catch (err) {
    setStatus("config.json could not be loaded: " + err.message, "error");
    return;
  }
  setStatus("Loading…");
  await refresh();
  if (els.status.textContent === "Loading…") setStatus("");
})();
