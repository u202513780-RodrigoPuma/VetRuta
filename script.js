document.addEventListener("DOMContentLoaded", () => {
  const AVAILABLE_SLOTS = ["09:00", "10:30", "12:00", "14:30", "16:00", "17:30"];

  // Estado inicial de citas (incluye ejemplos de citas pendientes y pasadas con registros)
  const defaultAppointments = [
    {
      id: 1,
      status: "pendiente",
      date: getFutureDate(2),
      time: "10:30",
      petName: "Max",
      petSpecies: "Perro - Labrador",
      reason: "Control dermatológico y refuerzo de vacuna",
      previousRecords: "Vacuna séxtuple aplicada hace 1 año. Alergia leve al pollo.",
      performedRecord: "",
      photo: ""
    },
    {
      id: 2,
      status: "pasada",
      date: getPastDate(18),
      time: "09:00",
      petName: "Max",
      petSpecies: "Perro - Labrador",
      reason: "Desparasitación y chequeo general",
      previousRecords: "Sin antecedentes quirúrgicos.",
      performedRecord: "Se administró antiparasitario oral (15 kg) y se confirmó peso saludable. Próximo control en 6 meses.",
      photo: ""
    },
    {
      id: 3,
      status: "pasada",
      date: getPastDate(45),
      time: "16:00",
      petName: "Luna",
      petSpecies: "Gato - Mestizo",
      reason: "Vacunación triple felina",
      previousRecords: "Primera dosis aplicada correctamente sin reacciones.",
      performedRecord: "Aplicación de refuerzo triple felina en miembro posterior derecho. Temperatura normal (38.4 °C).",
      photo: ""
    }
  ];

  let appointments = JSON.parse(localStorage.getItem("vetruta_appointments")) || defaultAppointments;
  let currentUser = JSON.parse(localStorage.getItem("vetruta_user")) || null;
  let uploadedPhotoBase64 = "";

  function getFutureDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  }

  function getPastDate(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split("T")[0];
  }

  function saveAppointments() {
    localStorage.setItem("vetruta_appointments", JSON.stringify(appointments));
  }

  // NAVEGACIÓN ENTRE VISTAS
  const views = document.querySelectorAll(".view");
  const hamburgerBtn = document.getElementById("hamburger-btn");
  const dropdownMenu = document.getElementById("dropdown-menu");

  function switchView(viewName) {
    views.forEach((section) => {
      const isTarget = section.id === `view-${viewName}`;
      section.hidden = !isTarget;
      section.classList.toggle("active", isTarget);
    });

    closeMenu();

    if (viewName === "reservar") {
      prepareBookingForm();
    } else if (viewName === "citas") {
      renderAppointments();
    } else if (viewName === "cuenta") {
      updateAccountView();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll("[data-view]").forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      switchView(trigger.getAttribute("data-view"));
    });
  });

  // MENÚ HAMBURGUESA DESPLEGABLE
  function closeMenu() {
    hamburgerBtn.classList.remove("open");
    dropdownMenu.classList.remove("open");
    hamburgerBtn.setAttribute("aria-expanded", "false");
  }

  hamburgerBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = dropdownMenu.classList.toggle("open");
    hamburgerBtn.classList.toggle("open", isOpen);
    hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", (e) => {
    if (!dropdownMenu.contains(e.target) && !hamburgerBtn.contains(e.target)) {
      closeMenu();
    }
  });

  // RESERVAR CITA Y HORARIOS DISPONIBLES
  const dateInput = document.getElementById("appointment-date");
  const slotsContainer = document.getElementById("time-slots");
  const selectedTimeInput = document.getElementById("selected-time");
  const photoInput = document.getElementById("pet-photo");
  const photoPreviewContainer = document.getElementById("photo-preview-container");
  const photoPreview = document.getElementById("photo-preview");
  const bookingForm = document.getElementById("booking-form");
  const bookingFeedback = document.getElementById("booking-feedback");

  function prepareBookingForm() {
    const today = new Date().toISOString().split("T")[0];
    dateInput.min = today;
    if (!dateInput.value) {
      dateInput.value = getFutureDate(1);
    }

    if (currentUser) {
      const petNameField = document.getElementById("pet-name");
      const petSpeciesField = document.getElementById("pet-species");
      if (!petNameField.value) petNameField.value = currentUser.petName || "";
      if (!petSpeciesField.value) petSpeciesField.value = currentUser.petInfo || "";
    }

    renderTimeSlots();
  }

  function renderTimeSlots() {
    const chosenDate = dateInput.value;
    const bookedTimes = appointments
      .filter((a) => a.status === "pendiente" && a.date === chosenDate)
      .map((a) => a.time);

    slotsContainer.innerHTML = "";
    selectedTimeInput.value = "";

    AVAILABLE_SLOTS.forEach((slot) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn";
      btn.textContent = slot;
      btn.disabled = bookedTimes.includes(slot);

      btn.addEventListener("click", () => {
        document.querySelectorAll(".slot-btn").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        selectedTimeInput.value = slot;
      });

      slotsContainer.appendChild(btn);
    });
  }

  dateInput.addEventListener("change", renderTimeSlots);

  photoInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) {
      uploadedPhotoBase64 = "";
      photoPreviewContainer.hidden = true;
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      uploadedPhotoBase64 = reader.result;
      photoPreview.src = uploadedPhotoBase64;
      photoPreviewContainer.hidden = false;
    };
    reader.readAsDataURL(file);
  });

  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();

    if (!selectedTimeInput.value) {
      bookingFeedback.textContent = "Por favor, selecciona un horario disponible.";
      return;
    }

    const newAppointment = {
      id: Date.now(),
      status: "pendiente",
      date: dateInput.value,
      time: selectedTimeInput.value,
      petName: document.getElementById("pet-name").value.trim(),
      petSpecies: document.getElementById("pet-species").value.trim(),
      reason: document.getElementById("visit-reason").value.trim(),
      previousRecords:
        document.getElementById("previous-records").value.trim() || "Sin registros previos ingresados.",
      performedRecord: "",
      photo: uploadedPhotoBase64
    };

    appointments.unshift(newAppointment);
    saveAppointments();

    bookingForm.reset();
    uploadedPhotoBase64 = "";
    photoPreviewContainer.hidden = true;
    bookingFeedback.textContent = "Cita reservada correctamente.";

    setTimeout(() => {
      bookingFeedback.textContent = "";
      switchView("citas");
    }, 900);
  });

  // CONSULTAR CITAS RESERVADAS (PENDIENTES Y PASADAS)
  const pendingList = document.getElementById("pending-list");
  const pastList = document.getElementById("past-list");

  document.querySelectorAll("[data-tab]").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const targetTab = tabBtn.getAttribute("data-tab");

      document.querySelectorAll("[data-tab]").forEach((b) => b.classList.remove("active"));
      tabBtn.classList.add("active");

      document.getElementById("tab-pendientes").hidden = targetTab !== "pendientes";
      document.getElementById("tab-pasadas").hidden = targetTab !== "pasadas";
    });
  });

  function renderAppointments() {
    const pending = appointments.filter((a) => a.status === "pendiente");
    const past = appointments.filter((a) => a.status === "pasada");

    pendingList.innerHTML = pending.length
      ? pending.map((item) => createAppointmentCard(item)).join("")
      : "<p>No tienes citas pendientes registradas.</p>";

    pastList.innerHTML = past.length
      ? past.map((item) => createAppointmentCard(item)).join("")
      : "<p>Aún no hay citas pasadas con registros.</p>";
  }

  function createAppointmentCard(item) {
    const isPending = item.status === "pendiente";
    const badgeClass = isPending ? "badge-pending" : "badge-past";
    const badgeText = isPending ? "Pendiente" : "Atendida";
    const photoHtml = item.photo
      ? `<img src="${item.photo}" alt="Foto de ${escapeHtml(item.petName)}" class="pet-thumb" />`
      : "";

    const recordSection = isPending
      ? `<div class="record-box"><strong>Registros anteriores enviados:</strong> ${escapeHtml(item.previousRecords)}</div>`
      : `<div class="record-box"><strong>Registro médico realizado:</strong> ${escapeHtml(item.performedRecord)}</div>`;

    return `
      <article class="appointment-card">
        <div class="appointment-top">
          <div>
            <span class="badge ${badgeClass}">${badgeText}</span>
            <h3>${escapeHtml(item.petName)}</h3>
            <small>${escapeHtml(item.petSpecies)}</small>
          </div>
          ${photoHtml}
        </div>
        <p><strong>Fecha y hora:</strong> ${escapeHtml(item.date)} - ${escapeHtml(item.time)}</p>
        <p><strong>Motivo:</strong> ${escapeHtml(item.reason)}</p>
        ${recordSection}
      </article>
    `;
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // CUENTA (INICIAR SESIÓN, REGISTRARSE Y DETALLES DE CUENTA)
  const authContainer = document.getElementById("auth-container");
  const profileContainer = document.getElementById("profile-container");
  const profileDetails = document.getElementById("profile-details");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const loginFeedback = document.getElementById("login-feedback");
  const accountBtnLabel = document.getElementById("account-btn-label");
  const logoutBtn = document.getElementById("logout-btn");

  document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-auth-tab");
      document.querySelectorAll("[data-auth-tab]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      loginForm.hidden = mode !== "login";
      registerForm.hidden = mode !== "register";
      loginFeedback.textContent = "";
    });
  });

  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const userData = {
      name: document.getElementById("reg-name").value.trim(),
      email: document.getElementById("reg-email").value.trim(),
      phone: document.getElementById("reg-phone").value.trim(),
      petName: document.getElementById("reg-pet-name").value.trim(),
      petInfo: document.getElementById("reg-pet-info").value.trim(),
      password: document.getElementById("reg-password").value
    };

    localStorage.setItem("vetruta_registered_user", JSON.stringify(userData));
    currentUser = userData;
    localStorage.setItem("vetruta_user", JSON.stringify(currentUser));
    updateHeaderAccountLabel();
    updateAccountView();
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const savedUser = JSON.parse(localStorage.getItem("vetruta_registered_user"));

    if (savedUser && savedUser.email === email && savedUser.password === password) {
      currentUser = savedUser;
      localStorage.setItem("vetruta_user", JSON.stringify(currentUser));
      updateHeaderAccountLabel();
      updateAccountView();
    } else {
      loginFeedback.textContent = "Correo o contraseña incorrectos. Si aún no tienes cuenta, selecciona 'Registrarse'.";
    }
  });

  logoutBtn.addEventListener("click", () => {
    currentUser = null;
    localStorage.removeItem("vetruta_user");
    updateHeaderAccountLabel();
    updateAccountView();
  });

  function updateHeaderAccountLabel() {
    accountBtnLabel.textContent = currentUser ? currentUser.name.split(" ")[0] : "Cuenta";
  }

  function updateAccountView() {
    if (currentUser) {
      authContainer.hidden = true;
      profileContainer.hidden = false;
      profileDetails.innerHTML = `
        <p><strong>Dueño:</strong> ${escapeHtml(currentUser.name)}</p>
        <p><strong>Correo:</strong> ${escapeHtml(currentUser.email)}</p>
        <p><strong>Teléfono:</strong> ${escapeHtml(currentUser.phone)}</p>
        <p><strong>Mascota registrada:</strong> ${escapeHtml(currentUser.petName)}</p>
        <p><strong>Datos de la mascota:</strong> ${escapeHtml(currentUser.petInfo)}</p>
      `;
    } else {
      authContainer.hidden = false;
      profileContainer.hidden = true;
    }
  }

  updateHeaderAccountLabel();
});