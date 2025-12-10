
let currentUser = null;
console.log("JS is Running")

const sections = {
    login: document.getElementById("login-section"),
    signup: document.getElementById("signup-section"),
    dashboard: document.getElementById("dashboard-section"),
    tasks: document.getElementById("tasks-section"),
    notes: document.getElementById("notes-section"),
}

//header-section
function renderHeader() {
    const userInfo = document.getElementById("user-info");
    const logoutButton = document.getElementById("logout-btn");
    const desktopNavLinks = document.getElementById("desktop-nav");

    if (currentUser) {
        userInfo.textContent = currentUser.email;
        logoutButton.style.display = "inline";
        desktopNavLinks.querySelector("#nav-dashboard").style.display = "inline";
        desktopNavLinks.querySelector("#nav-tasks").style.display = "inline";
        desktopNavLinks.querySelector("#nav-notes").style.display = "inline";

    }
    else {
        userInfo.textContent = "";
        logoutButton.style.display = "none";
        desktopNavLinks.querySelector("#nav-tasks").style.display = "none";
        desktopNavLinks.querySelector("#nav-notes").style.display = "none";
        desktopNavLinks.querySelector("#nav-dashboard").style.display = "none";
    }
}

document.getElementById("logout-btn").addEventListener('click', () => {
    localStorage.removeItem("user");
    currentUser = null;
    window.location.hash = "#login";
    route();
});

function route() {
    const hash = window.location.hash || "#";
    renderHeader();

    if (currentUser) {
        const page = hash.substring(1) || 'dashboard';
        showSections(page);
        switch (page) {
            case 'dashboard':
                renderDashboard();
                break;

            case 'tasks':
                renderTasks();
                break;

            case 'notes':
                renderNotes();
                break;

            default:
                showSections("dashboard");
        }

    } else {
        if (hash === "#signup") {
            showSections("signup");
        } else {
            showSections("login");
        }
    }

}

// dashboard || notes || login || signup || tasks
function showSections(sectionName) {

    const availableSections = Object.values(sections);
    // console.log(availableSections)

    // remove all the sections from UI
    availableSections.forEach((item) => {
        item.classList.remove('active');
    });

    // just show the current section passed in the argument
    if (sections[sectionName]) {
        sections[sectionName].classList.add('active');
    }
}


function renderDashboard() {
    sections.dashboard.innerHTML = `
        <h2>Welcome to your Dashboard</h2> 
        ${currentUser.userName} ! 
        <p>Choose Either Tasks or Notes to Continue</p>
    `;
    document.getElementById("user-info").textContent = currentUser.userEmail;
}

function renderNotes() {
    const { createNote, readNotes, updateNote, deleteNote } = notesCRUD(currentUser.id);

    const form = document.getElementById("add-note-form");
    const notesList = document.getElementById("notes-list");
    const searchInput = document.getElementById("notes-search");
    const sortSelect = document.getElementById("notes-filter-sort"); // after you rename in HTML
    const colorFilter = document.getElementById("note-color-filter");

    let notes = [];

    async function fetchNotes() {
        notes = await readNotes();
        renderList();
    }

    function filteredAndSortedNotes() {
        let filtered = [...notes];

        // search
        const query = (searchInput.value || "").toLowerCase();
        if (query) {
            filtered = filtered.filter(
                n =>
                    n.title.toLowerCase().includes(query) ||
                    n.content.toLowerCase().includes(query)
            );
        }

        // color filter
        if (colorFilter.value !== "all") {
            filtered = filtered.filter(n => n.color === colorFilter.value);
        }

        // sort
        if (sortSelect.value === "createdAt_asc") {
            filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        } else {
            // default: newest first
            filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }

        return filtered;
    }

    function renderList() {
        const list = filteredAndSortedNotes();

        if (!notesList) return;

        if (list.length === 0) {
            notesList.innerHTML = "<p>No notes found</p>";
            return;
        }

        notesList.innerHTML = list.map(renderNoteItem).join("");

        // attach events for edit & delete
        list.forEach(note => {
            const delBtn = document.getElementById(`note-del-${note.id}`);
            const editBtn = document.getElementById(`note-edit-${note.id}`);

            if (delBtn) {
                delBtn.addEventListener("click", async () => {
                    await deleteNote(note.id);
                    renderNotes(); // reload
                });
            }

            if (editBtn) {
                editBtn.addEventListener("click", () => {
                    showEditNoteModal(note, updateNote, renderNotes);
                });
            }
        });
    }

    // handle add note (avoid adding multiple listeners → use { once: true } or remove previous)
    form.onsubmit = async (e) => {
        e.preventDefault();

        const title = document.getElementById("note-title").value;
        const content = document.getElementById("note-content").value;
        const color = document.getElementById("note-color").value;

        await createNote({ title, content, color });
        form.reset();
        fetchNotes();
    };

    // filters
    searchInput.oninput = renderList;
    sortSelect.onchange = renderList;
    colorFilter.onchange = renderList;

    fetchNotes();
}


function renderTasks() {
    const { createTask, readTasks, updateTask, deleteTask } = tasksCRUD(currentUser.id);

    // get the add task button
    const addTaskButton = document.getElementById("add-task-btn");

    // listen for the click event
    addTaskButton.addEventListener("click", () => {

        // get the modal and display
        const modal = document.getElementById("task-modal");
        modal.style.display = "flex";

        // get the form and reset it
        const form = document.getElementById("add-task-form");

        document.getElementById("task-modal-title").textContent = "Add New Task";
        form.reset();

        // handle the form event
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            try {
                const newTask = {
                    title: document.getElementById("task-title").value,
                    description: document.getElementById("task-desc").value,
                    priority: document.getElementById("task-priority").value,
                    color: document.getElementById("task-color").value
                }
                await createTask(newTask);
                modal.style.display = "none";
                renderTasks();
            } catch (err) {
                console.error("Error adding task:", err);
            }
        })

        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                modal.style.display = "none";
            }
        });
    });

    // get all tasks from the database
    let tasks = [];
    async function fetchTasks() {
        tasks = await readTasks();
        renderList();
    }
    fetchTasks();

    // control the render
    function renderList() {
        // the node where we want to attach the tasks
        const list = document.getElementById("tasks-list");

        // if any kind of falsy value mainly something empty is received
        if (!list) {
            return;
        }

        if (tasks.length > 0) {
            // [ {item1}, {item2}, {item3}, {item4}, {item5}]
            list.innerHTML = tasks.map((item) => renderTaskItems(item)).join("");
        } else {
            list.innerHTML = "<p>No tasks found</p>";
        }

        tasks.forEach((task) => {
            // handle complete
            const checkBtn = document.getElementById('task-check-' + task.id)
            checkBtn.addEventListener('change', async (e) => {
                const status = e.target.checked;
                console.log(task);
                console.log(status);
                task = { ...task, completed: status }
                await updateTask(task);
                renderTasks();
            })

            // handle delete
            const delBtn = document.getElementById('task-del-' + task.id);
            delBtn.addEventListener('click', async () => {
                await deleteTask(task.id);
                renderTasks();
            })

            // handle edit
            const editBtn = document.getElementById('task-edit-' + task.id);
            editBtn.addEventListener('click', () => {
                showEditTaskModal(task, updateTask, renderTasks);
            })
        })
    }
}


function showEditTaskModal(task, updateTask, renderTasks) {

    const modal = document.getElementById("task-modal");
    modal.style.display = "flex";

    const form = document.getElementById("add-task-form");
    document.getElementById("task-modal-title").textContent = "Update Task";

    document.getElementById("task-title").value = task.title;
    document.getElementById("task-desc").value = task.description;
    document.getElementById("task-priority").value = task.priority;
    document.getElementById("task-color").value = task.color;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const updatedTask = {
                title: document.getElementById("task-title").value,
                description: document.getElementById("task-desc").value,
                priority: document.getElementById("task-priority").value,
                color: document.getElementById("task-color").value
            }


            task = {
                ...task,
                title: updatedTask.title,
                description: updatedTask.description,
                priority: updatedTask.priority,
                color: updateTask.color,
            };

            await updateTask(task);
            modal.style.display = "none";
            renderTasks();
        } catch (err) {
            console.error("Error adding task:", err);
        }

        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                modal.style.display = "none";
            }
        });
    });
}


function handleSignup() {
    const signUpForm = document.getElementById("signup-form");

    signUpForm.addEventListener("submit", async (e) => {
        e.preventDefault(); // prevent the default behaviour

        const userName = document.getElementById("signup-username").value;
        const userEmail = document.getElementById("signup-email").value;
        const userPassword = document.getElementById("signup-password").value;

        try {
            const res = await fetch(`http://localhost:3000/users?userEmail=${encodeURIComponent(userEmail)}`);
            // ?userEmail checks if the email is present in the database or not and creates a new url with the useremail
            // encodeURIComponent in built fun which adds %etc to the exiting email and sends the same to the backend
            const data = await res.json(); // res is like a package that still needs to be “unpacked” to get the actual JSON data.
            console.log("data"); // It reads the response body and converts it from JSON format (plain text) into a real JavaScript object or array.

            if (data.length > 0) { // checks if email is present 
                throw new Error("User Already Exists"); // this is given to the catch block and it is now given to the catch block 
            }

            const createdUser = await fetch(`http://localhost:3000/users`, { // creating new user credentials
                method: "POST",
                headers: {
                    'Content-Type': "application/json",
                },
                body: JSON.stringify({ userName, userEmail, userPassword }) // we can only send in stringfy or buffer to  the backend
            });
            // header tells what type of data is being sent
            // Content-Type → specifies the format.
            // "application/json" → means the body of your request contains JSON text.
            // If you didn’t set this header, the backend wouldn’t know how to read what you sent.
            // body : This is the actual data you’re sending — the content of your POST request.
            // Before stringify :{ userName: "Rishi", userEmail: "rishi@gmail.com", userPassword: "123" }
            //After stringify : "{\"userName\":\"Rishi\",\"userEmail\":\"rishi@gmail.com\",\"userPassword\":\"123\"}"
            

            const newUser = await createdUser.json();
            currentUser = newUser;


            localStorage.setItem("user", JSON.stringify(currentUser));

        } catch (error) {
            document.getElementById("signup-error").textContent = error.message;
        }

        // window.location.hash = "#dashboard";
    });

    window.location.hash = "#dashboard";
    route();
}


function handleLogin() {
    const logInForm = document.getElementById("login-form");

    logInForm.addEventListener("submit", async (e) => {
        e.preventDefault(); // prevent the default behaviour

        const userEmail = document.getElementById("login-email").value;
        const userPassword = document.getElementById("login-password").value;
        console.log(userEmail, userPassword)

        try {
            const res = await fetch(`http://localhost:3000/users?userEmail=${encodeURIComponent(userEmail)}`);
            const data = await res.json();

            if (data.length === 0) {
                throw new Error("Invalid Email and Password");
            }

            if (data.length > 0 && userPassword === data[0].userPassword) {
                currentUser = data[0];
                localStorage.setItem("user", JSON.stringify(currentUser));
                window.location.hash = "#dashboard";
            }
            else {
                throw new Error("Password is Not Correct");
            }

            // re-route the user

        } catch (error) {
            document.getElementById("login-error").textContent = error.message;
        }
    });
}

function initializeApplication() {

    const storedUser = localStorage.getItem("user");
    currentUser = storedUser ? JSON.parse(storedUser) : null;
    route();

    handleSignup();
    handleLogin();
}

initializeApplication();

window.addEventListener("hashchange", route);

function tasksCRUD(currentUserId) {

    const STORAGE_KEY = "tasks-" + currentUserId; // local storage key
    const BASE_URL = "http://localhost:3000/tasks"; // backend url

    // check in local storage
    function loadTasksFromLocalStorage() {
        const tasks = localStorage.getItem(STORAGE_KEY);
        return tasks ? JSON.parse(tasks) : [];
    }

    // save to local storage
    function saveTasksToLocalStorage(tasks) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }

    // create tasks
    async function createTask(task) {
        try {
            task.userId = currentUserId;
            task.completed = false;
            task.createdAt = new Date().toString();

            console.log(task);

            const response = await fetch(BASE_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(task)
            });

            const savedTask = await response.json();

            const localStorageTasks = loadTasksFromLocalStorage();
            localStorageTasks.push(savedTask);

            saveTasksToLocalStorage(localStorageTasks);

        } catch (error) {
            console.log("Error While Creating Task: ", error.message);
            return null;
        }
    }

    // read task
    async function readTasks() {

        const localStorageTasks = loadTasksFromLocalStorage();
        if (localStorageTasks.length > 0) {
            return localStorageTasks;
        }

        try {
            const response = await fetch(`${BASE_URL}?userId=${currentUserId}`); // GET
            const tasks = await response.json();
            saveTasksToLocalStorage(tasks);
            return tasks;
        } catch (error) {
            console.log("Error While Reading Tasks: ", error.message);
            return [];
        }
    }

    // update task
    async function updateTask(task) {
        try {
            const response = await fetch(`${BASE_URL}/${task.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(task)
            });

            const updatedTask = await response.json();
            const localStorageTasks = loadTasksFromLocalStorage();

            const taskIndex = localStorageTasks.findIndex(t => t.id === task.id);

            if (taskIndex !== -1) {
                localStorageTasks[taskIndex] = updatedTask;
                saveTasksToLocalStorage(localStorageTasks);
            }
        } catch (error) {
            console.log("Error While Updating Task: ", error.message);
        }
    }

    // delete task
    async function deleteTask(taskId) {
        try {
            const response = await fetch(`${BASE_URL}/${taskId}`, {
                method: "DELETE"
            });

            if (response.ok) {
                const localStorageTasks = loadTasksFromLocalStorage();
                const updatedTasks = localStorageTasks.filter(t => t.id !== taskId);
                saveTasksToLocalStorage(updatedTasks);
            } else {
                console.log("Error While Deleting Task: ", response.statusText);
            }
        } catch (error) {
            console.log("Error While Deleting Task: ", error.message);
        }
    }

    return {
        createTask,
        readTasks,
        updateTask,
        deleteTask
    };
}

/** 
 *              task = {
 *                  name: "Task Name",
 *                  description: "Task Description",
 *                  id: "unique-task-id",
 *                  userId: "user-id",
 *                   priority: "high|medium|low",
 *                  color: "task-color",
 *                  completed: false,
 *                   createdAt: new Date().toISOString()
 *              }
 * 
 * 
*/

function notesCRUD(currentUserId) {
    const STORAGE_KEY = "notes-" + currentUserId;
    const BASE_URL = "http://localhost:3000/notes";

    function loadNotesFromLocalStorage() {
        const notes = localStorage.getItem(STORAGE_KEY);
        return notes ? JSON.parse(notes) : [];
    }

    function saveNotesToLocalStorage(notes) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    }

    // CREATE
    async function createNote(note) {
        try {
            note.userId = currentUserId;
            note.createdAt = new Date().toString();

            const response = await fetch(BASE_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(note)
            });

            const savedNote = await response.json();
            const localNotes = loadNotesFromLocalStorage();
            localNotes.push(savedNote);
            saveNotesToLocalStorage(localNotes);
        } catch (err) {
            console.error("Error while creating note:", err.message);
            return null;
        }
    }

    // READ
    async function readNotes() {
        const localNotes = loadNotesFromLocalStorage();
        if (localNotes.length > 0) return localNotes;

        try {
            const res = await fetch(`${BASE_URL}?userId=${currentUserId}`);
            const notes = await res.json();
            saveNotesToLocalStorage(notes);
            return notes;
        } catch (err) {
            console.error("Error while reading notes:", err.message);
            return [];
        }
    }

    // UPDATE
    async function updateNote(note) {
        try {
            const res = await fetch(`${BASE_URL}/${note.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(note)
            });

            const updatedNote = await res.json();
            const localNotes = loadNotesFromLocalStorage();
            const idx = localNotes.findIndex(n => n.id === note.id);

            if (idx !== -1) {
                localNotes[idx] = updatedNote;
                saveNotesToLocalStorage(localNotes);
            }
        } catch (err) {
            console.error("Error while updating note:", err.message);
        }
    }

    // DELETE
    async function deleteNote(noteId) {
        try {
            const res = await fetch(`${BASE_URL}/${noteId}`, {
                method: "DELETE"
            });

            if (res.ok) {
                const localNotes = loadNotesFromLocalStorage();
                const updated = localNotes.filter(n => n.id !== noteId);
                saveNotesToLocalStorage(updated);
            } else {
                console.error("Error while deleting note:", res.statusText);
            }
        } catch (err) {
            console.error("Error while deleting note:", err.message);
        }
    }

    return { createNote, readNotes, updateNote, deleteNote };
}



function renderTaskItems(task) {
    return `
          <div class="task-item" data-color="${task.color}">
              <div class="task-header">
                  <h3>${task.title}</h3>
                  <div>
                      <button id="task-edit-${task.id
        }" class="task-edit-btn">✏️</button>
                      <input type="checkbox" id="task-check-${task.id}" ${task.completed ? "checked" : ""
        } />
                  </div>
              </div>
              <div class="task-description">${task.description
        }</div>
              <div class="task-footer">
                  <span>${new Date(task.createdAt).toLocaleDateString()}</span>
                  <button id="task-del-${task.id}">🗑️</button>
              </div>
          </div>
      `;
}


function renderNoteItem(note) {
    return `
      <div class="note-item" data-color="${note.color}">
        <div class="note-header">
          <div class="note-title">${note.title}</div>
          <div>
            <button id="note-edit-${note.id}" class="note-edit-btn">✏️</button>
            <button id="note-del-${note.id}">🗑️</button>
          </div>
        </div>
        <div class="note-content">
          ${note.content}
        </div>
        <div class="note-footer">
          <span class="note-date">${new Date(note.createdAt).toLocaleDateString()}</span>
        </div>
      </div>
    `;
}
