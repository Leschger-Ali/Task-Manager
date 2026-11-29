/* Getting all Elements that we need */
// "Mark Pending ↩️"
const totalTasksCount = document.getElementById("txtTotalCount");
const totalTasksInTasksContainer = document.getElementById("txtTasksByStatus");

const pendingTasks = document.getElementById("txtPendindCount");
const doneTasks = document.getElementById("txtDoneCount");

const tasksContainer = document.querySelector(".tasks-container");

// Task Info
const taskNumber = document.getElementById("txtTaskNumber");
const taskStaus = document.getElementById("txtTaskStatus");
const taskCreation = document.getElementById("txtTaskCreation");
const taskTitle = document.getElementById("inputTaskTitle");
const taskDescription = document.getElementById("inputTaskDescription");

// buttons
const allButton = document.getElementById("btnAll");
const pendingButton = document.getElementById("btnPending");
const doneButton = document.getElementById("btnDone");
const seedButton = document.getElementById("btnSeed");
const clearAllButton = document.getElementById("btnClearAll");
const resetButton = document.getElementById("btnReset");
const addButton = document.getElementById("btnAddTask");
const deleteButton = document.getElementById("btnDelete");
const changStatusButton = document.getElementById("btnStatus");

let totalTaskCount = 0;
let pendingTaskCount = 0;
let doneTaskCount = 0;

function updateTaskCounts(tasks) {
  totalTaskCount = tasks.length;
  pendingTaskCount = 0;
  doneTaskCount = 0;

  for (const task of tasks) {
    if (task.status === "pending") {
      pendingTaskCount++;
    } else if (task.status === "done") {
      doneTaskCount++;
    }
  }

  totalTasksCount.textContent = totalTaskCount;
  pendingTasks.textContent = pendingTaskCount;
  doneTasks.textContent = doneTaskCount;
}
/* IndexDB */

/* IndexedDB Setup */

let db;
const dbRequest = indexedDB.open("task_db", 1);

dbRequest.onupgradeneeded = function (event) {
  db = event.target.result;

  if (!db.objectStoreNames.contains("tasks")) {
    db.createObjectStore("tasks", {
      keyPath: "id",
      autoIncrement: true,
    });
  }
};

dbRequest.onsuccess = function (event) {
  db = event.target.result;
  loadTasks();
};

dbRequest.onerror = function (event) {
  console.error("IndexedDB error:", event.target.error);
};

/* Task Data & Database Operations */

function buildTaskObject() {
  const title = taskTitle.value.trim();
  const description = taskDescription.value.trim();

  return {
    title,
    description,
    status: "pending",
    createdAt: new Date().toLocaleString("de-DE"),
  };
}

function saveTaskToDB(taskData, onSuccess) {
  if (!db) {
    console.error("Database is not ready yet.");
    return;
  }

  const tx = db.transaction("tasks", "readwrite");
  const store = tx.objectStore("tasks");
  const addRequest = store.add(taskData);

  addRequest.onsuccess = (event) => {
    const savedTask = {
      ...taskData,
      id: event.target.result,
    };

    if (typeof onSuccess === "function") {
      onSuccess(savedTask);
    }
  };

  addRequest.onerror = () => {
    console.error("Failed to add task:", addRequest.error);
  };
}

function clearTaskInputs() {
  taskTitle.value = "";
  taskDescription.value = "";
}

function handleAddTask() {
  const newTask = buildTaskObject();
  if (!newTask.title) return;

  saveTaskToDB(newTask, (savedTask) => {
    createTaskCard(savedTask);
    clearTaskInputs();
  });
}

addButton.addEventListener("click", handleAddTask);

/* Task Card DOM Builders */

function createTaskMeta(task) {
  const isDone = task.status === "done";
  const pillStateClass = isDone ? "done-pill" : "pending-pill";

  const pillContainer = document.createElement("div");
  pillContainer.className = "pill-container";

  const numberPill = document.createElement("span");
  numberPill.className = `pill ${pillStateClass}`;

  const numberSpan = document.createElement("span");
  numberSpan.className = "task-number";
  numberSpan.textContent = task.id;

  numberPill.append("#", numberSpan);

  const statusPill = document.createElement("span");
  statusPill.className = `pill task-status ${pillStateClass}`;
  statusPill.textContent = isDone ? "Done" : "Pending";

  const creationPill = document.createElement("span");
  creationPill.className = `pill task-creation ${pillStateClass}`;
  creationPill.textContent = `Created: ${task.createdAt}`;

  pillContainer.append(numberPill, statusPill, creationPill);
  return pillContainer;
}

function createTaskInfo(task) {
  const taskInfoDiv = document.createElement("div");
  taskInfoDiv.className = "task-info";

  const titleEl = document.createElement("h2");
  titleEl.className = "task-title";
  titleEl.textContent = task.title;

  const descEl = document.createElement("p");
  descEl.className = "task-para faded";
  descEl.textContent = task.description || "";

  taskInfoDiv.append(titleEl, descEl, createTaskMeta(task));
  return taskInfoDiv;
}

function createTaskActions(task) {
  const isDone = task.status === "done";
  const taskButtonsDiv = document.createElement("div");
  taskButtonsDiv.className = "task-buttons";

  const statusBtn = document.createElement("button");
  statusBtn.type = "button";
  statusBtn.className = isDone
    ? "done-button btn-status"
    : "pending-button btn-status";
  statusBtn.textContent = isDone ? "Mark Pending ↩️" : "Mark Done ✅";

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn-delete";
  deleteBtn.textContent = "Delete 🗑️";

  taskButtonsDiv.append(statusBtn, deleteBtn);
  updateEmptyTaskMessage();
  return taskButtonsDiv;
}
function createTaskCard(task) {
  const tasksSection = document.querySelector("section.tasks-card");
  if (!tasksSection) return null;

  const tasksContainer = document.querySelector(".tasks-container");
  if (!tasksContainer) return null;
  const isDone = task.status === "done";
  const taskDiv = document.createElement("div");
  taskDiv.className = isDone ? "task is-done" : "task";
  taskDiv.dataset.id = task.id;

  taskDiv.append(createTaskInfo(task), createTaskActions(task));

  tasksContainer.append(taskDiv);

  return taskDiv;
}

/* To Show the Tasks always */

function loadTasks() {
  const transaction = db.transaction("tasks", "readonly");
  const store = transaction.objectStore("tasks");
  const tasksRequest = store.getAll();

  tasksRequest.onsuccess = function () {
    updateTaskCounts(tasksRequest.result);
    renderTasks(tasksRequest.result);
  };

  tasksRequest.onerror = function () {
    console.error("Failed to load tasks:", tasksRequest.error);
  };
}

function clearAllTasks() {
  const tasksArry = document.querySelectorAll(".tasks-container .task");
  tasksArry.forEach((task) => task.remove());
}

function renderTasks(tasks) {
  clearAllTasks();
  tasks.forEach((task) => {
    createTaskCard(task);
  });
  updateEmptyTaskMessage();
}

/* To delete all of the Tasks */
clearAllButton.addEventListener("click", () => {
  const confirmed = window.confirm(
    "Delete all saved tasks? This cannot be undone.",
  );
  if (!confirmed) return;
  const transaction = db.transaction("tasks", "readwrite");
  const store = transaction.objectStore("tasks");

  store.clear();

  transaction.oncomplete = () => {
    renderTasks([]);
  };

  transaction.onabort = () => {
    console.error("Failed to clear tasks:", transaction.error);
  };
});

/* To add sample Tasks */
seedButton.addEventListener("click", () => {
  const createdAt = new Date().toLocaleString("de-DE");

  const sampleTasks = [
    {
      title: "Prepare quiz questions",
      description: "Write five questions about DOM events.",
      status: "pending",
      createdAt,
    },
    {
      title: "Test task filters",
      description: "Check the Pending and Done filters.",
      status: "pending",
      createdAt,
    },
    {
      title: "Create the task form",
      description: "Add the title and description fields.",
      status: "pending",
      createdAt,
    },
  ];

  sampleTasks.forEach((task) => {
    saveTaskToDB(task, (savedTask) => {
      createTaskCard(savedTask);
    });
  });
});

/* To reset the Inputs */
resetButton.addEventListener("click", clearTaskInputs);

/* To add Border for activ Button All Pending Done */
const filterButtons = document.querySelectorAll(".filters button");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
  });
});

/* To show or unshow empty div */
const emptyTaskMessage = document.querySelector(".empty-task");

function updateEmptyTaskMessage() {
  const hasVisibleTasks =
    document.querySelector(".tasks-container .task") !== null;
  emptyTaskMessage.hidden = hasVisibleTasks;
}

/* How to delelte a single Task */

tasksContainer.addEventListener("click", (event) => {
  const button = event.target.closest(".btn-delete, .btn-status");
  if (!button) return;

  const taskCard = button.closest(".task");
  const taskId = Number(taskCard.dataset.id);
  //pending-button
  if (
    button.matches(".btn-status") &&
    button.classList.contains("pending-button")
  ) {
    button.classList.replace("pending-button", "done-button");
  }

  if (button.classList.contains("")) {
  }

  if (button.classList.contains("btn-status")) {
    toggleTaskStatus(taskId);
    return;
  }

  if (window.confirm("Delete this task?")) {
    deleteTask(taskId);
  }
});

function deleteTask(id) {
  if (!Number.isSafeInteger(id) || id < 1) return;

  const transaction = db.transaction("tasks", "readwrite");
  const store = transaction.objectStore("tasks");

  store.delete(id);

  transaction.oncomplete = () => {
    loadTasks();
  };

  transaction.onabort = () => {
    console.error("Failed to delete task:", transaction.error);
  };
}

function toggleTaskStatus(taskId) {
  const transaction = db.transaction("tasks", "readwrite");
  const store = transaction.objectStore("tasks");
  const request = store.get(taskId);

  request.onsuccess = () => {
    const task = request.result;
    if (!task) return;

    task.status = task.status === "pending" ? "done" : "pending";
    store.put(task);
  };

  transaction.oncomplete = () => {
    loadTasks();
  };

  transaction.onabort = () => {
    console.error("Failed to update task status:", transaction.error);
  };
}

/* 

function refreshTaskNumbers(container) {
  const tasks = container.querySelectorAll('.task');
  tasks.forEach((task, index) => {
    const badge = task.querySelector('.task-number');
    if (badge) {
      badge.textContent = `#${index + 1}`;
    }
  });
}


 */
