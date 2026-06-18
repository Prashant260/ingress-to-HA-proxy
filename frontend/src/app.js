const list = document.querySelector("#todo-list");
const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const statusText = document.querySelector("#api-status");
const refreshButton = document.querySelector("#refresh-button");

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function renderTodos(todos) {
  list.innerHTML = "";

  if (todos.length === 0) {
    const item = document.createElement("li");
    item.className = "empty";
    item.textContent = "No tasks yet.";
    list.appendChild(item);
    return;
  }

  for (const todo of todos) {
    const item = document.createElement("li");
    item.className = todo.completed ? "todo completed" : "todo";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.addEventListener("change", async () => {
      await request(`/api/todos/${todo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: checkbox.checked })
      });
      await loadTodos();
    });

    const title = document.createElement("span");
    title.textContent = todo.title;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-button";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      await request(`/api/todos/${todo.id}`, { method: "DELETE" });
      await loadTodos();
    });

    item.append(checkbox, title, remove);
    list.appendChild(item);
  }
}

async function checkHealth() {
  try {
    const health = await request("/api/healthz");
    statusText.textContent = `API ${health.status}, database ${health.database}`;
    statusText.className = "status healthy";
  } catch (error) {
    statusText.textContent = "API unavailable";
    statusText.className = "status unhealthy";
  }
}

async function loadTodos() {
  try {
    const todos = await request("/api/todos");
    renderTodos(todos);
    await checkHealth();
  } catch (error) {
    list.innerHTML = "";
    const item = document.createElement("li");
    item.className = "empty";
    item.textContent = "Could not load tasks. Check API and database pods.";
    list.appendChild(item);
    await checkHealth();
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const title = input.value.trim();
  if (!title) {
    return;
  }

  await request("/api/todos", {
    method: "POST",
    body: JSON.stringify({ title })
  });

  input.value = "";
  await loadTodos();
});

refreshButton.addEventListener("click", loadTodos);

loadTodos();
