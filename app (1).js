(function () {
  const STORAGE_KEY = "accordMasterDashboard.v2";
  const LEGACY_STORAGE_KEY = "etiDailyTasks.v1";
  const AUTO_NOTIFY_ENDPOINT = "http://127.0.0.1:8765/api/notify-task";
  const DEFAULT_REMINDER_MINUTES = 30;
  const NOTIFICATION_CHECK_MS = 60000;
  const OWNER_NAME = "Eti";
  const OWNER_WHATSAPP = "8801839447947";

  const departments = [
    { id: "lead-generation", name: "Lead Generation", short: "LG", color: "#ef476f", categories: ["Prospecting", "Research", "Verification", "List Cleaning", "Reporting"] },
    { id: "email-marketing", name: "Email Marketing", short: "EM", color: "#f59e0b", categories: ["Campaign Setup", "Copy Review", "Sending", "Replies", "Reporting"] },
    { id: "market-research", name: "Market Research", short: "MR", color: "#06b6d4", categories: ["Industry Research", "Competitor Research", "Data Collection", "Summary", "Reporting"] },
    { id: "project-management", name: "Project Management", short: "PM", color: "#8b5cf6", categories: ["Planning", "Deadline", "Client Update", "Review", "Reporting"] },
    { id: "team-operations", name: "Team Operations", short: "TO", color: "#22c55e", categories: ["Assignment", "Follow Up", "Quality Check", "Training", "Reporting"] }
  ];

  const defaultMembers = [
    { id: uid(), name: OWNER_NAME, role: "Department Head", departmentId: "team-operations", whatsapp: OWNER_WHATSAPP, email: "", telegram: "", locked: true },
    { id: uid(), name: "Rajjabi", role: "Team Lead", departmentId: "lead-generation", whatsapp: "", email: "", telegram: "" },
    { id: uid(), name: "Rahed", role: "Team Lead", departmentId: "market-research", whatsapp: "", email: "", telegram: "" },
    { id: uid(), name: "Shifti", role: "Email Verification", departmentId: "email-marketing", whatsapp: "", email: "", telegram: "" },
    { id: uid(), name: "Milon", role: "Researcher", departmentId: "market-research", whatsapp: "", email: "", telegram: "" }
  ];

  const templates = [
    ["Review yesterday's pending work", "team-operations", "Follow Up", "High", OWNER_NAME],
    ["Set top 3 daily priorities for every department", "project-management", "Planning", "High", OWNER_NAME],
    ["Build fresh lead list from LinkedIn and Google search", "lead-generation", "Prospecting", "High", "Rajjabi"],
    ["Verify company, website, industry, and decision maker", "lead-generation", "Verification", "High", "Rahed"],
    ["Clean duplicate, bounced, and invalid lead records", "lead-generation", "List Cleaning", "Medium", OWNER_NAME],
    ["Segment leads by industry, country, and campaign fit", "lead-generation", "Research", "Medium", OWNER_NAME],
    ["Prepare email campaign contact sheet", "email-marketing", "Campaign Setup", "High", OWNER_NAME],
    ["Check subject lines, email copy, and merge fields", "email-marketing", "Copy Review", "High", "Shifti"],
    ["Review campaign replies, bounces, and unsubscribes", "email-marketing", "Replies", "High", OWNER_NAME],
    ["Update interested prospect follow-up status", "email-marketing", "Replies", "High", OWNER_NAME],
    ["Research target market trends and competitor signals", "market-research", "Industry Research", "Medium", "Milon"],
    ["Prepare daily research summary for project decisions", "market-research", "Summary", "Medium", OWNER_NAME],
    ["Check client project deadlines and blockers", "project-management", "Deadline", "High", OWNER_NAME],
    ["Send client update for active projects", "project-management", "Client Update", "Medium", OWNER_NAME],
    ["Follow up with team members on blockers", "team-operations", "Follow Up", "Medium", OWNER_NAME],
    ["Review quality score for submitted research", "team-operations", "Quality Check", "High", OWNER_NAME]
  ];

  const state = {
    selectedDate: todayIso(),
    selectedDepartmentId: null,
    activeFilter: "all",
    data: loadData()
  };

  const els = {
    departmentNav: document.getElementById("departmentNav"),
    masterViewBtn: document.getElementById("masterViewBtn"),
    loadTemplateBtn: document.getElementById("loadTemplateBtn"),
    clearDoneBtn: document.getElementById("clearDoneBtn"),
    enableNotificationsBtn: document.getElementById("enableNotificationsBtn"),
    notificationStatus: document.getElementById("notificationStatus"),
    autoNotifyStatus: document.getElementById("autoNotifyStatus"),
    datePicker: document.getElementById("datePicker"),
    prevDayBtn: document.getElementById("prevDayBtn"),
    nextDayBtn: document.getElementById("nextDayBtn"),
    dayName: document.getElementById("dayName"),
    pageTitle: document.getElementById("pageTitle"),
    totalCount: document.getElementById("totalCount"),
    doneCount: document.getElementById("doneCount"),
    pendingCount: document.getElementById("pendingCount"),
    overdueCount: document.getElementById("overdueCount"),
    progressFill: document.getElementById("progressFill"),
    progressLabel: document.getElementById("progressLabel"),
    departmentGrid: document.getElementById("departmentGrid"),
    taskForm: document.getElementById("taskForm"),
    taskTitle: document.getElementById("taskTitle"),
    taskDepartment: document.getElementById("taskDepartment"),
    taskCategory: document.getElementById("taskCategory"),
    taskPriority: document.getElementById("taskPriority"),
    taskOwner: document.getElementById("taskOwner"),
    taskClient: document.getElementById("taskClient"),
    taskDeadline: document.getElementById("taskDeadline"),
    taskReminder: document.getElementById("taskReminder"),
    composerTitle: document.getElementById("composerTitle"),
    activeDepartmentLabel: document.getElementById("activeDepartmentLabel"),
    taskListTitle: document.getElementById("taskListTitle"),
    taskList: document.getElementById("taskList"),
    taskTemplate: document.getElementById("taskTemplate"),
    savedState: document.getElementById("savedState"),
    memberForm: document.getElementById("memberForm"),
    memberName: document.getElementById("memberName"),
    memberRole: document.getElementById("memberRole"),
    memberDepartment: document.getElementById("memberDepartment"),
    memberWhatsapp: document.getElementById("memberWhatsapp"),
    memberEmail: document.getElementById("memberEmail"),
    memberTelegram: document.getElementById("memberTelegram"),
    memberList: document.getElementById("memberList"),
    clientForm: document.getElementById("clientForm"),
    clientName: document.getElementById("clientName"),
    clientWhatsapp: document.getElementById("clientWhatsapp"),
    clientEmail: document.getElementById("clientEmail"),
    clientList: document.getElementById("clientList"),
    dailyNotes: document.getElementById("dailyNotes"),
    dailyReport: document.getElementById("dailyReport"),
    copyReportBtn: document.getElementById("copyReportBtn"),
    exportBtn: document.getElementById("exportBtn"),
    importInput: document.getElementById("importInput")
  };

  function uid() {
    return globalThis.crypto && globalThis.crypto.randomUUID
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        migrateData(data);
        return data;
      }

      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        const data = migrateLegacy(JSON.parse(legacy));
        migrateData(data);
        return data;
      }
    } catch {
      return freshData();
    }

    return freshData();
  }

  function freshData() {
    return {
      days: {},
      members: defaultMembers.map((member) => ({ ...member })),
      clients: [],
      notificationLog: {}
    };
  }

  function migrateLegacy(legacy) {
    const data = freshData();
    Object.entries(legacy.days || {}).forEach(([date, day]) => {
      data.days[date] = {
        notes: day.notes || "",
        tasks: (day.tasks || []).map((task) => ({
          id: task.id || uid(),
          title: task.title || "Untitled task",
          departmentId: mapLegacyDepartment(task.area, task.category),
          category: task.category || "Planning",
          priority: task.priority || "Medium",
          owner: task.owner || OWNER_NAME,
          clientId: "",
          deadline: task.deadline || "",
          reminderMinutes: Number(task.reminderMinutes || DEFAULT_REMINDER_MINUTES),
          done: Boolean(task.done),
          createdAt: task.createdAt || new Date().toISOString(),
          completedAt: task.completedAt || null
        }))
      };
    });

    (legacy.teamMembers || []).forEach((member) => {
      if (!data.members.some((item) => item.name.toLowerCase() === member.name.toLowerCase())) {
        data.members.push({
          id: uid(),
          name: member.name,
          role: member.role || "Team Member",
          departmentId: "team-operations",
          whatsapp: member.whatsapp || "",
          email: member.email || "",
          telegram: member.telegram || ""
        });
      }
    });

    return data;
  }

  function mapLegacyDepartment(area, category) {
    if (category === "Lead Generation") return "lead-generation";
    if (category === "Email Marketing") return "email-marketing";
    if (category === "Market Research") return "market-research";
    if (area === "Project Management") return "project-management";
    return "team-operations";
  }

  function migrateData(data) {
    if (!data.days || typeof data.days !== "object") data.days = {};
    if (!Array.isArray(data.members)) data.members = [];
    if (!Array.isArray(data.clients)) data.clients = [];
    if (!data.notificationLog || typeof data.notificationLog !== "object") data.notificationLog = {};

    defaultMembers.forEach((member) => {
      if (!data.members.some((item) => item.name.toLowerCase() === member.name.toLowerCase())) {
        data.members.push({ ...member });
      }
    });

    data.members = data.members
      .filter((member) => member.name)
      .map((member) => ({
        id: member.id || uid(),
        name: member.name.trim(),
        role: (member.role || "Team Member").trim(),
        departmentId: member.departmentId || "team-operations",
        whatsapp: (member.whatsapp || "").trim(),
        email: (member.email || "").trim(),
        telegram: (member.telegram || "").trim(),
        locked: Boolean(member.locked || member.name === OWNER_NAME)
      }))
      .filter((member, index, members) => members.findIndex((item) => item.name.toLowerCase() === member.name.toLowerCase()) === index);

    data.clients = data.clients.map((client) => ({
      id: client.id || uid(),
      name: (client.name || "Client").trim(),
      whatsapp: (client.whatsapp || "").trim(),
      email: (client.email || "").trim()
    }));

    Object.values(data.days).forEach((day) => {
      if (!Array.isArray(day.tasks)) day.tasks = [];
      if (typeof day.notes !== "string") day.notes = "";
      day.tasks.forEach((task) => {
        task.id = task.id || uid();
        task.title = task.title || "Untitled task";
        task.departmentId = departments.some((department) => department.id === task.departmentId) ? task.departmentId : "team-operations";
        task.category = task.category || getDepartment(task.departmentId).categories[0];
        task.priority = task.priority || "Medium";
        task.owner = task.owner || OWNER_NAME;
        task.clientId = task.clientId || "";
        task.deadline = task.deadline || "";
        task.reminderMinutes = Number(task.reminderMinutes || DEFAULT_REMINDER_MINUTES);
        task.done = Boolean(task.done);
        task.createdAt = task.createdAt || new Date().toISOString();
        task.completedAt = task.completedAt || null;
      });
    });
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    els.savedState.textContent = "Saved";
  }

  function ensureDay(date) {
    if (!state.data.days[date]) {
      state.data.days[date] = { tasks: [], notes: "" };
    }
    return state.data.days[date];
  }

  function getDepartment(id) {
    return departments.find((department) => department.id === id) || departments[0];
  }

  function getMember(name) {
    return state.data.members.find((member) => member.name === name) || state.data.members[0];
  }

  function getClient(id) {
    return state.data.clients.find((client) => client.id === id) || null;
  }

  function selectedDepartment() {
    return state.selectedDepartmentId ? getDepartment(state.selectedDepartmentId) : null;
  }

  function tasksForSelectedDate() {
    return ensureDay(state.selectedDate).tasks;
  }

  function filteredTasks() {
    let tasks = tasksForSelectedDate();
    if (state.selectedDepartmentId) {
      tasks = tasks.filter((task) => task.departmentId === state.selectedDepartmentId);
    }
    if (state.activeFilter === "pending") {
      tasks = tasks.filter((task) => !task.done);
    }
    if (state.activeFilter === "completed") {
      tasks = tasks.filter((task) => task.done);
    }
    return tasks.sort((a, b) => priorityWeight(b.priority) - priorityWeight(a.priority) || (a.deadline || "z").localeCompare(b.deadline || "z"));
  }

  function priorityWeight(priority) {
    return { Low: 1, Medium: 2, High: 3 }[priority] || 2;
  }

  function render() {
    const day = ensureDay(state.selectedDate);
    const allTasks = day.tasks;
    const visibleTasks = filteredTasks();
    const done = allTasks.filter((task) => task.done).length;
    const pending = allTasks.length - done;
    const overdue = allTasks.filter(isOverdue).length;
    const progress = allTasks.length ? Math.round((done / allTasks.length) * 100) : 0;
    const active = selectedDepartment();

    els.datePicker.value = state.selectedDate;
    els.dayName.textContent = formatDayName(state.selectedDate);
    els.pageTitle.textContent = active ? `${active.name} Dashboard` : "All Department Progress";
    els.totalCount.textContent = allTasks.length;
    els.doneCount.textContent = done;
    els.pendingCount.textContent = pending;
    els.overdueCount.textContent = overdue;
    els.progressFill.style.width = `${progress}%`;
    els.progressLabel.textContent = `${progress}% complete across ${departments.length} departments`;
    els.composerTitle.textContent = active ? `Add task to ${active.name}` : "Add task to any department";
    els.activeDepartmentLabel.textContent = active ? active.name : "Master View";
    els.taskListTitle.textContent = active ? `${active.name} Tasks` : "All Department Tasks";
    els.dailyNotes.value = day.notes;

    renderDepartmentNav();
    renderDepartmentGrid();
    renderFilterButtons();
    renderDepartmentOptions();
    renderOwnerOptions();
    renderClientOptions();
    renderTasks(visibleTasks);
    renderMembers();
    renderClients();
    renderReport();
    updateNotificationStatus();
  }

  function renderDepartmentNav() {
    els.departmentNav.innerHTML = "";
    departments.forEach((department) => {
      const button = document.createElement("button");
      button.className = "nav-item";
      button.classList.toggle("active", state.selectedDepartmentId === department.id);
      button.type = "button";
      button.dataset.department = department.id;
      button.innerHTML = `<span class="nav-dot" style="background:${department.color}"></span><span>${department.name}</span>`;
      button.addEventListener("click", () => selectDepartment(department.id));
      els.departmentNav.appendChild(button);
    });
  }

  function renderDepartmentGrid() {
    els.departmentGrid.innerHTML = "";
    departments.forEach((department) => {
      const tasks = tasksForSelectedDate().filter((task) => task.departmentId === department.id);
      const done = tasks.filter((task) => task.done).length;
      const pending = tasks.length - done;
      const overdue = tasks.filter(isOverdue).length;
      const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
      const card = document.createElement("button");
      card.className = "department-card";
      card.type = "button";
      card.classList.toggle("active", state.selectedDepartmentId === department.id);
      card.style.setProperty("--department-color", department.color);
      card.innerHTML = `
        <span class="department-badge">${department.short}</span>
        <strong>${department.name}</strong>
        <span>${tasks.length} tasks · ${pending} pending · ${overdue} overdue</span>
        <span class="progress-track"><span style="width:${progress}%"></span></span>
        <span class="card-progress">${progress}% complete</span>
      `;
      card.addEventListener("click", () => selectDepartment(department.id));
      els.departmentGrid.appendChild(card);
    });
  }

  function renderFilterButtons() {
    document.querySelectorAll(".filter-button").forEach((button) => {
      button.classList.toggle("active", button.dataset.filter === state.activeFilter);
    });
  }

  function renderDepartmentOptions() {
    const current = els.taskDepartment.value || state.selectedDepartmentId || departments[0].id;
    const memberCurrent = els.memberDepartment.value || state.selectedDepartmentId || departments[0].id;
    els.taskDepartment.innerHTML = "";
    els.memberDepartment.innerHTML = "";

    departments.forEach((department) => {
      els.taskDepartment.appendChild(new Option(department.name, department.id));
      els.memberDepartment.appendChild(new Option(department.name, department.id));
    });

    els.taskDepartment.value = departments.some((department) => department.id === current) ? current : departments[0].id;
    els.memberDepartment.value = departments.some((department) => department.id === memberCurrent) ? memberCurrent : departments[0].id;
    renderCategoryOptions();
  }

  function renderCategoryOptions() {
    const department = getDepartment(els.taskDepartment.value || state.selectedDepartmentId || departments[0].id);
    const current = els.taskCategory.value;
    els.taskCategory.innerHTML = "";
    department.categories.forEach((category) => els.taskCategory.appendChild(new Option(category, category)));
    els.taskCategory.value = department.categories.includes(current) ? current : department.categories[0];
  }

  function renderOwnerOptions() {
    const current = els.taskOwner.value || OWNER_NAME;
    els.taskOwner.innerHTML = "";
    state.data.members.forEach((member) => {
      els.taskOwner.appendChild(new Option(`${member.name} - ${member.role}`, member.name));
    });
    els.taskOwner.value = state.data.members.some((member) => member.name === current) ? current : OWNER_NAME;
  }

  function renderClientOptions() {
    const current = els.taskClient.value;
    els.taskClient.innerHTML = "";
    els.taskClient.appendChild(new Option("No client", ""));
    state.data.clients.forEach((client) => els.taskClient.appendChild(new Option(client.name, client.id)));
    els.taskClient.value = state.data.clients.some((client) => client.id === current) ? current : "";
  }

  function renderTasks(tasks) {
    els.taskList.innerHTML = "";
    if (!tasks.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No tasks in this view yet.";
      els.taskList.appendChild(empty);
      return;
    }

    tasks.forEach((task) => els.taskList.appendChild(buildTaskNode(task)));
  }

  function buildTaskNode(task) {
    const node = els.taskTemplate.content.firstElementChild.cloneNode(true);
    const department = getDepartment(task.departmentId);
    const client = getClient(task.clientId);
    node.classList.toggle("done", task.done);
    node.classList.toggle("overdue", isOverdue(task));
    node.classList.toggle("due-today", isDueToday(task));
    node.style.setProperty("--department-color", department.color);
    node.dataset.id = task.id;
    node.querySelector(".task-title").textContent = task.title;
    node.querySelector(".department").textContent = department.name;
    node.querySelector(".category").textContent = task.category;
    node.querySelector(".owner").textContent = task.owner;
    node.querySelector(".client").textContent = client ? client.name : "Internal";
    node.querySelector(".deadline").textContent = formatDeadline(task.deadline);

    const priority = node.querySelector(".priority-pill");
    priority.textContent = task.priority;
    priority.classList.add(`priority-${task.priority.toLowerCase()}`);

    node.querySelector(".check-button").addEventListener("click", () => toggleTask(task.id));
    node.querySelector(".delete-button").addEventListener("click", () => deleteTask(task.id));
    node.querySelector(".notify-button").addEventListener("click", () => sendAutomaticNotification(task, state.selectedDate, "manual"));
    node.querySelector(".whatsapp-button").href = buildWhatsAppUrl(task);
    node.querySelector(".email-button").href = buildEmailUrl(task);
    return node;
  }

  function renderMembers() {
    els.memberList.innerHTML = "";
    state.data.members.forEach((member) => {
      const department = getDepartment(member.departmentId);
      const row = document.createElement("div");
      row.className = "mini-row";
      row.innerHTML = `
        <div>
          <strong>${escapeHtml(member.name)}</strong>
          <span>${escapeHtml(member.role)} · ${escapeHtml(department.name)}</span>
          <small>${member.email || "No email"} · ${member.telegram || "No Telegram"} · ${member.whatsapp || "No WhatsApp"}</small>
        </div>
      `;
      if (!member.locked) {
        const button = document.createElement("button");
        button.className = "mini-danger";
        button.type = "button";
        button.textContent = "Remove";
        button.addEventListener("click", () => removeMember(member.id));
        row.appendChild(button);
      }
      els.memberList.appendChild(row);
    });
  }

  function renderClients() {
    els.clientList.innerHTML = "";
    if (!state.data.clients.length) {
      const empty = document.createElement("p");
      empty.className = "subtle";
      empty.textContent = "No clients added yet.";
      els.clientList.appendChild(empty);
      return;
    }

    state.data.clients.forEach((client) => {
      const row = document.createElement("div");
      row.className = "mini-row";
      row.innerHTML = `
        <div>
          <strong>${escapeHtml(client.name)}</strong>
          <span>${client.email || "No email"} · ${client.whatsapp || "No WhatsApp"}</span>
        </div>
      `;
      const button = document.createElement("button");
      button.className = "mini-danger";
      button.type = "button";
      button.textContent = "Remove";
      button.addEventListener("click", () => removeClient(client.id));
      row.appendChild(button);
      els.clientList.appendChild(row);
    });
  }

  function renderReport() {
    const tasks = tasksForSelectedDate();
    const lines = [
      `Total: ${tasks.length}`,
      `Completed: ${tasks.filter((task) => task.done).length}`,
      `Pending: ${tasks.filter((task) => !task.done).length}`,
      `Overdue: ${tasks.filter(isOverdue).length}`,
      ...departments.map((department) => `${department.name}: ${tasks.filter((task) => task.departmentId === department.id).length}`)
    ];
    els.dailyReport.innerHTML = "";
    lines.forEach((line) => {
      const p = document.createElement("p");
      p.textContent = line;
      els.dailyReport.appendChild(p);
    });
  }

  function createTask() {
    return {
      id: uid(),
      title: els.taskTitle.value.trim(),
      departmentId: els.taskDepartment.value,
      category: els.taskCategory.value,
      priority: els.taskPriority.value,
      owner: els.taskOwner.value,
      clientId: els.taskClient.value,
      deadline: els.taskDeadline.value,
      reminderMinutes: Number(els.taskReminder.value || DEFAULT_REMINDER_MINUTES),
      done: false,
      createdAt: new Date().toISOString(),
      completedAt: null
    };
  }

  function addTask(task, shouldNotify = true) {
    ensureDay(state.selectedDate).tasks.unshift(task);
    saveData();
    render();
    if (shouldNotify) sendAutomaticNotification(task, state.selectedDate, "created");
  }

  function selectDepartment(id) {
    state.selectedDepartmentId = id;
    state.activeFilter = "all";
    els.taskDepartment.value = id;
    renderCategoryOptions();
    render();
  }

  function toggleTask(id) {
    const task = tasksForSelectedDate().find((item) => item.id === id);
    if (!task) return;
    task.done = !task.done;
    task.completedAt = task.done ? new Date().toISOString() : null;
    saveData();
    render();
  }

  function deleteTask(id) {
    const day = ensureDay(state.selectedDate);
    day.tasks = day.tasks.filter((task) => task.id !== id);
    saveData();
    render();
  }

  function addMember() {
    const name = els.memberName.value.trim();
    if (!name) return;
    if (state.data.members.some((member) => member.name.toLowerCase() === name.toLowerCase())) {
      alert("This member already exists.");
      return;
    }
    state.data.members.push({
      id: uid(),
      name,
      role: els.memberRole.value.trim() || "Team Member",
      departmentId: els.memberDepartment.value,
      whatsapp: els.memberWhatsapp.value.trim(),
      email: els.memberEmail.value.trim(),
      telegram: els.memberTelegram.value.trim()
    });
    saveData();
    render();
  }

  function removeMember(id) {
    const member = state.data.members.find((item) => item.id === id);
    if (!member || member.locked) return;
    const assigned = tasksForSelectedDate().filter((task) => task.owner === member.name).length;
    if (assigned && !confirm(`${member.name} has ${assigned} tasks today. Remove member anyway?`)) return;
    state.data.members = state.data.members.filter((item) => item.id !== id);
    saveData();
    render();
  }

  function addClient() {
    const name = els.clientName.value.trim();
    if (!name) return;
    state.data.clients.push({
      id: uid(),
      name,
      whatsapp: els.clientWhatsapp.value.trim(),
      email: els.clientEmail.value.trim()
    });
    saveData();
    render();
  }

  function removeClient(id) {
    Object.values(state.data.days).forEach((day) => {
      day.tasks.forEach((task) => {
        if (task.clientId === id) task.clientId = "";
      });
    });
    state.data.clients = state.data.clients.filter((client) => client.id !== id);
    saveData();
    render();
  }

  function loadTemplates() {
    const existing = new Set(tasksForSelectedDate().map((task) => `${task.departmentId}:${task.title.toLowerCase()}`));
    const created = [];
    templates.forEach(([title, departmentId, category, priority, owner]) => {
      const key = `${departmentId}:${title.toLowerCase()}`;
      if (existing.has(key)) return;
      const task = {
        id: uid(),
        title,
        departmentId,
        category,
        priority,
        owner,
        clientId: "",
        deadline: "",
        reminderMinutes: DEFAULT_REMINDER_MINUTES,
        done: false,
        createdAt: new Date().toISOString(),
        completedAt: null
      };
      tasksForSelectedDate().push(task);
      created.push(task);
    });
    saveData();
    render();
    created.forEach((task) => sendAutomaticNotification(task, state.selectedDate, "created"));
  }

  function clearDone() {
    const day = ensureDay(state.selectedDate);
    day.tasks = day.tasks.filter((task) => !task.done);
    saveData();
    render();
  }

  function moveDate(days) {
    const date = new Date(`${state.selectedDate}T00:00:00`);
    date.setDate(date.getDate() + days);
    state.selectedDate = date.toISOString().slice(0, 10);
    render();
  }

  function getRecipients(task) {
    const recipients = [];
    const owner = getMember(task.owner);
    const manager = getMember(OWNER_NAME);
    if (manager) recipients.push(manager);
    if (owner && owner.name !== OWNER_NAME) recipients.push(owner);
    return recipients.filter((person, index, people) => people.findIndex((item) => item.name === person.name) === index);
  }

  async function sendAutomaticNotification(task, date, eventType) {
    const payload = {
      task,
      date,
      eventType,
      recipients: getRecipients(task),
      ownerEmail: getMember(task.owner).email || "",
      whatsappNumber: OWNER_WHATSAPP,
      message: buildNotificationMessage(task, eventType)
    };

    try {
      const response = await fetch(AUTO_NOTIFY_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      const sent = (result.email && result.email.sent) || (result.telegram && result.telegram.sent);
      const saved = (result.email && result.email.saved) || (result.telegram && result.telegram.saved);
      els.autoNotifyStatus.textContent = sent
        ? "Email/Telegram notification sent."
        : saved
          ? "Notification saved to outbox. Add email/Telegram settings to send live."
          : "Notification could not be sent.";
    } catch {
      els.autoNotifyStatus.textContent = "Start the auto-send server for email/Telegram.";
    }
  }

  function checkDeadlineNotifications() {
    const now = Date.now();
    const canShowBrowserAlert = "Notification" in window && Notification.permission === "granted";
    Object.entries(state.data.days).forEach(([date, day]) => {
      day.tasks.forEach((task) => {
        if (!task.deadline || task.done) return;
        const deadlineTime = new Date(task.deadline).getTime();
        const reminderTime = deadlineTime - Number(task.reminderMinutes || 0) * 60 * 1000;
        const key = `${task.id}:${task.deadline}:${task.reminderMinutes}`;
        if (state.data.notificationLog[key] || now < reminderTime) return;
        state.data.notificationLog[key] = new Date().toISOString();
        saveData();
        if (canShowBrowserAlert) {
          new Notification("Task deadline reminder", { body: `${task.title} - ${formatDeadline(task.deadline)}`, tag: key });
        }
        sendAutomaticNotification(task, date, "reminder");
      });
    });
  }

  function buildNotificationMessage(task, eventType) {
    const department = getDepartment(task.departmentId);
    const client = getClient(task.clientId);
    const label = eventType === "created" ? "New task assigned" : eventType === "manual" ? "Task notification" : "Task deadline reminder";
    return [
      label,
      `Department: ${department.name}`,
      `Task: ${task.title}`,
      `Owner: ${task.owner}`,
      `Client: ${client ? client.name : "Internal"}`,
      `Priority: ${task.priority}`,
      `Deadline: ${task.deadline ? formatDeadline(task.deadline) : "No deadline"}`,
      `Reminder: ${formatReminder(task.reminderMinutes)}`,
      `Date: ${state.selectedDate}`
    ].join("\n");
  }

  function buildWhatsAppUrl(task) {
    const client = getClient(task.clientId);
    const owner = getMember(task.owner);
    const number = client && client.whatsapp ? client.whatsapp : owner.whatsapp || OWNER_WHATSAPP;
    return `https://wa.me/${normalizePhone(number)}?text=${encodeURIComponent(buildNotificationMessage(task, "manual"))}`;
  }

  function buildEmailUrl(task) {
    const client = getClient(task.clientId);
    const owner = getMember(task.owner);
    const email = client && client.email ? client.email : owner.email || "";
    const subject = `Task update: ${task.title}`;
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildNotificationMessage(task, "manual"))}`;
  }

  function normalizePhone(value) {
    const clean = String(value || OWNER_WHATSAPP).replace(/[^\d]/g, "");
    return clean || OWNER_WHATSAPP;
  }

  function isOverdue(task) {
    return Boolean(task.deadline && !task.done && new Date(task.deadline).getTime() < Date.now());
  }

  function isDueToday(task) {
    return Boolean(task.deadline && !task.done && task.deadline.slice(0, 10) === todayIso());
  }

  function formatDeadline(deadline) {
    if (!deadline) return "No deadline";
    const value = new Date(deadline);
    const label = value.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    if (value.getTime() < Date.now()) return `Overdue - ${label}`;
    if (deadline.slice(0, 10) === todayIso()) return `Due today - ${label}`;
    return `Deadline - ${label}`;
  }

  function formatReminder(minutes) {
    const value = Number(minutes || 0);
    if (value === 0) return "At deadline";
    if (value === 15) return "15 minutes before";
    if (value === 30) return "30 minutes before";
    if (value === 60) return "1 hour before";
    if (value === 1440) return "1 day before";
    return `${value} minutes before`;
  }

  function formatDayName(date) {
    const selected = new Date(`${date}T00:00:00`);
    const label = selected.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    return date === todayIso() ? `Today - ${label}` : label;
  }

  function getReportText() {
    const tasks = tasksForSelectedDate();
    return [
      `Master Dashboard Report - ${state.selectedDate}`,
      `Total: ${tasks.length}`,
      `Completed: ${tasks.filter((task) => task.done).length}`,
      `Pending: ${tasks.filter((task) => !task.done).length}`,
      `Overdue: ${tasks.filter(isOverdue).length}`,
      "",
      ...departments.map((department) => {
        const departmentTasks = tasks.filter((task) => task.departmentId === department.id);
        const done = departmentTasks.filter((task) => task.done).length;
        return `${department.name}: ${done}/${departmentTasks.length} complete`;
      }),
      "",
      "Pending Tasks:",
      ...tasks.filter((task) => !task.done).map((task) => `- ${task.title} (${getDepartment(task.departmentId).name}, ${task.owner}) - ${formatDeadline(task.deadline)}`),
      "",
      `Notes: ${ensureDay(state.selectedDate).notes || "None"}`
    ].join("\n");
  }

  function updateNotificationStatus() {
    if (!("Notification" in window)) {
      els.notificationStatus.textContent = "Browser alerts are not supported here.";
      els.enableNotificationsBtn.disabled = true;
      return;
    }
    if (Notification.permission === "granted") {
      els.notificationStatus.textContent = "Browser alerts are active.";
      els.enableNotificationsBtn.textContent = "Browser Alerts Enabled";
      return;
    }
    if (Notification.permission === "denied") {
      els.notificationStatus.textContent = "Browser alerts are blocked.";
      els.enableNotificationsBtn.textContent = "Alerts Blocked";
      return;
    }
    els.notificationStatus.textContent = "Enable alerts for local deadline popups.";
  }

  async function requestNotifications() {
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }
    updateNotificationStatus();
    checkDeadlineNotifications();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#039;"
    }[char]));
  }

  els.masterViewBtn.addEventListener("click", () => {
    state.selectedDepartmentId = null;
    state.activeFilter = "all";
    render();
  });

  els.loadTemplateBtn.addEventListener("click", loadTemplates);
  els.clearDoneBtn.addEventListener("click", clearDone);
  els.enableNotificationsBtn.addEventListener("click", requestNotifications);
  els.prevDayBtn.addEventListener("click", () => moveDate(-1));
  els.nextDayBtn.addEventListener("click", () => moveDate(1));
  els.datePicker.addEventListener("change", () => {
    state.selectedDate = els.datePicker.value || todayIso();
    render();
  });

  els.taskDepartment.addEventListener("change", renderCategoryOptions);
  els.taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addTask(createTask());
    els.taskForm.reset();
    els.taskDepartment.value = state.selectedDepartmentId || departments[0].id;
    renderCategoryOptions();
    els.taskPriority.value = "Medium";
    els.taskOwner.value = OWNER_NAME;
    els.taskReminder.value = String(DEFAULT_REMINDER_MINUTES);
    els.taskTitle.focus();
  });

  document.querySelectorAll(".filter-button").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".filter-button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      state.activeFilter = button.dataset.filter;
      render();
    });
  });

  els.memberForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addMember();
    els.memberForm.reset();
    els.memberDepartment.value = state.selectedDepartmentId || departments[0].id;
  });

  els.clientForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addClient();
    els.clientForm.reset();
  });

  els.dailyNotes.addEventListener("input", () => {
    els.savedState.textContent = "Saving...";
    ensureDay(state.selectedDate).notes = els.dailyNotes.value;
    saveData();
    renderReport();
  });

  els.copyReportBtn.addEventListener("click", async () => {
    const report = getReportText();
    try {
      await navigator.clipboard.writeText(report);
      els.copyReportBtn.textContent = "Copied";
      setTimeout(() => {
        els.copyReportBtn.textContent = "Copy Report";
      }, 1200);
    } catch {
      alert(report);
    }
  });

  els.exportBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `accord-master-dashboard-${todayIso()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  });

  els.importInput.addEventListener("change", async () => {
    const [file] = els.importInput.files;
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      migrateData(imported);
      state.data = imported;
      saveData();
      render();
    } catch {
      alert("This backup file could not be imported.");
    } finally {
      els.importInput.value = "";
    }
  });

  ensureDay(state.selectedDate);
  render();
  setInterval(checkDeadlineNotifications, NOTIFICATION_CHECK_MS);
  checkDeadlineNotifications();
})();
