/**
 * main.js
 * Lógica de interacción del sitio de Yoltek:
 *  - Acordeón de preguntas frecuentes
 *  - Widget de chat flotante por pasos (EmailJS)
 *  - Animaciones de aparición en scroll
 */

// Objeto global para recopilar los datos durante el flujo del chat
let chatData = {
  from_name: "",
  reply_to: "",
  message: "",
  company_name: "",
};

document.addEventListener("DOMContentLoaded", () => {
  initFaqAccordion();
  initChatWidget();
  initScrollAnimations();
});

/* ==========================================================================
   1. Acordeón de FAQ
   ========================================================================== */
function initFaqAccordion() {
  const faqButtons = document.querySelectorAll("[data-faq-toggle]");

  faqButtons.forEach((button) => {
    button.addEventListener("click", () => toggleFaq(button));
  });
}

function toggleFaq(button) {
  const content = button.nextElementSibling;
  const icon = button.querySelector(".material-symbols-outlined");

  // Cierra cualquier otro FAQ abierto
  document.querySelectorAll(".faq-content").forEach((item) => {
    if (item !== content) {
      item.style.maxHeight = null;
      const otherIcon = item.previousElementSibling?.querySelector(".material-symbols-outlined");
      if (otherIcon) otherIcon.style.transform = "rotate(0deg)";
      item.previousElementSibling?.classList.remove("bg-white/5");
    }
  });

  const isOpen = Boolean(content.style.maxHeight);

  if (isOpen) {
    content.style.maxHeight = null;
    if (icon) icon.style.transform = "rotate(0deg)";
    button.classList.remove("bg-white/5");
  } else {
    content.style.maxHeight = `${content.scrollHeight}px`;
    if (icon) icon.style.transform = "rotate(180deg)";
    button.classList.add("bg-white/5");
  }
}

/* ==========================================================================
   2. Widget de Chat e Integración con EmailJS
   ========================================================================== */
function initChatWidget() {
  const chatToggleBtn = document.getElementById("chat-toggle");
  const chatWindow = document.getElementById("chat-window");
  const chatCloseBtn = document.getElementById("chat-close");

  const stepContactForm = document.getElementById("chat-step-contact");
  const stepMessageForm = document.getElementById("chat-step-message");
  const stepCompanyForm = document.getElementById("chat-step-company");

  // Control para abrir y cerrar la ventana flotante
  const toggleChat = () => {
    if (!chatWindow) return;

    if (chatWindow.classList.contains("hidden")) {
      chatWindow.classList.remove("hidden");
      requestAnimationFrame(() => {
        chatWindow.classList.remove("scale-0", "opacity-0");
        chatWindow.classList.add("scale-100", "opacity-100");
      });
    } else {
      chatWindow.classList.add("scale-0", "opacity-0");
      chatWindow.classList.remove("scale-100", "opacity-100");
      setTimeout(() => chatWindow.classList.add("hidden"), 300);
    }
  };

  if (chatToggleBtn) chatToggleBtn.addEventListener("click", toggleChat);
  if (chatCloseBtn) chatCloseBtn.addEventListener("click", toggleChat);

  if (stepContactForm) stepContactForm.addEventListener("submit", handleChatContactStep);
  if (stepMessageForm) stepMessageForm.addEventListener("submit", handleChatMessageStep);
  if (stepCompanyForm) stepCompanyForm.addEventListener("submit", handleChatCompanyStep);
}

/** Paso 1: Nombre y Correo */
function handleChatContactStep(event) {
  event.preventDefault();

  const nameInput = document.getElementById("chat-name");
  const emailInput = document.getElementById("chat-email");

  if (!nameInput || !nameInput.value.trim()) {
    if (nameInput) nameInput.reportValidity();
    return;
  }

  if (!emailInput || !emailInput.checkValidity()) {
    if (emailInput) emailInput.reportValidity();
    return;
  }

  chatData.from_name = nameInput.value.trim();
  chatData.reply_to = emailInput.value.trim();

  appendChatBubble(`${chatData.from_name} (${chatData.reply_to})`, "user");
  appendChatBubble("Perfecto. Ahora cuéntame, ¿qué necesitas?", "bot");

  goToStep("chat-step-contact", "chat-step-message");
}

/** Paso 2: Mensaje/Necesidad del cliente */
function handleChatMessageStep(event) {
  event.preventDefault();

  const input = document.getElementById("chat-message-input");
  if (!input || !input.value.trim()) {
    if (input) input.reportValidity();
    return;
  }

  chatData.message = input.value.trim();

  appendChatBubble(chatData.message, "user");
  appendChatBubble("Genial, por último, ¿cuál es el nombre de tu empresa?", "bot");

  goToStep("chat-step-message", "chat-step-company");
  input.value = "";
}

/** Paso 3: Nombre de la empresa y envío mediante EmailJS */
async function handleChatCompanyStep(event) {
  event.preventDefault();

  const companyInput = document.getElementById("chat-company");
  const submitButton = document.getElementById("chat-form-submit");
  const feedback = document.getElementById("chat-form-feedback");

  if (!companyInput || !companyInput.value.trim()) {
    if (companyInput) companyInput.reportValidity();
    return;
  }

  chatData.company_name = companyInput.value.trim();

  if (!window.emailjs) {
    showFeedback(feedback, "El servicio de envío no está disponible. Intenta más tarde.", "error");
    return;
  }

  appendChatBubble(chatData.company_name, "user");

  const originalButtonText = submitButton ? submitButton.textContent : "Enviar solicitud";
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Enviando...";
  }
  showFeedback(feedback, "", null);

  try {
    // 1) Envío principal a Yoltek
    await emailjs.send(
      EMAILJS_CONFIG.SERVICE_ID,
      EMAILJS_CONFIG.TEMPLATE_ID,
      chatData
    );

    // 2) Autorespuesta al cliente (si existe plantilla definida)
    if (EMAILJS_CONFIG.AUTOREPLY_TEMPLATE_ID && EMAILJS_CONFIG.AUTOREPLY_TEMPLATE_ID.trim() !== "") {
      try {
        await emailjs.send(
          EMAILJS_CONFIG.SERVICE_ID,
          EMAILJS_CONFIG.AUTOREPLY_TEMPLATE_ID,
          chatData
        );
      } catch (autoReplyError) {
        console.warn("No se pudo enviar la autorespuesta al cliente:", autoReplyError);
      }
    }

    appendChatBubble(
      `¡Gracias, ${chatData.from_name}! Ya recibimos tu solicitud y te contactaremos muy pronto a ${chatData.reply_to}.`,
      "bot"
    );

    resetChatFlow();
  } catch (error) {
    console.error("Error al enviar la solicitud mediante EmailJS:", error);
    showFeedback(feedback, "No se pudo enviar tu solicitud. Intenta nuevamente.", "error");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  }
}

/** Transición entre vistas de formulario dentro del widget */
function goToStep(currentStepId, nextStepId) {
  document.getElementById(currentStepId)?.classList.add("hidden");
  document.getElementById(nextStepId)?.classList.remove("hidden");
}

/** Reinicia el widget al estado inicial tras un envío exitoso */
function resetChatFlow() {
  chatData = { from_name: "", reply_to: "", message: "", company_name: "" };

  const contactStep = document.getElementById("chat-step-contact");
  const messageStep = document.getElementById("chat-step-message");
  const companyStep = document.getElementById("chat-step-company");

  if (contactStep) contactStep.reset();
  if (messageStep) messageStep.reset();
  if (companyStep) companyStep.reset();

  companyStep?.classList.add("hidden");
  messageStep?.classList.add("hidden");
  contactStep?.classList.remove("hidden");
}

/** Crea e inserta los globos de texto en el historial del chat */
function appendChatBubble(text, sender) {
  const messagesContainer = document.getElementById("chat-messages");
  if (!messagesContainer) return;

  const bubble = document.createElement("div");
  bubble.textContent = text;
  bubble.className =
    sender === "user"
      ? "bg-primary text-on-primary p-4 rounded-2xl rounded-tr-none max-w-[85%] ml-auto text-sm leading-relaxed whitespace-pre-line"
      : "bg-surface-container p-4 rounded-2xl rounded-tl-none text-on-surface max-w-[85%] border border-white/5 text-sm leading-relaxed whitespace-pre-line";

  messagesContainer.appendChild(bubble);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

/** Muestra mensajes de estado en el formulario */
function showFeedback(feedbackEl, message, type) {
  if (!feedbackEl) return;

  feedbackEl.classList.remove("hidden", "text-error", "text-primary");

  if (!message) {
    feedbackEl.classList.add("hidden");
    feedbackEl.textContent = "";
    return;
  }

  feedbackEl.textContent = message;
  feedbackEl.classList.add(type === "error" ? "text-error" : "text-primary");
}

/* ==========================================================================
   3. Animaciones al hacer Scroll
   ========================================================================== */
function initScrollAnimations() {
  const targets = document.querySelectorAll(
    "#services .glass-card, #success-cases .group, #about .order-1"
  );

  targets.forEach((el) => el.classList.add("scroll-animate"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  targets.forEach((el) => observer.observe(el));
}