/**
 * Línea del tiempo romántica - JavaScript puro
 *
 * Este script detecta cuando los eventos de la línea del tiempo
 * entran en el viewport y activa sus animaciones mediante CSS
 */

// Esperar a que el DOM esté completamente cargado
document.addEventListener("DOMContentLoaded", function () {
  /**
   * Reproducción automática del audio de fondo
   */
  const backgroundMusic = document.getElementById("backgroundMusic");
  let audioStarted = false;

  if (backgroundMusic) {
    // Establecer volumen moderado (40% del máximo)
    backgroundMusic.volume = 0.4;

    // Función para iniciar el audio
    function startAudio() {
      if (!audioStarted) {
        const playPromise = backgroundMusic.play();

        if (playPromise !== undefined) {
          playPromise
            .then(function () {
              audioStarted = true;
              console.log("🎵 Música de fondo iniciada");
            })
            .catch(function (error) {
              console.log("⏸️ Reproducción bloqueada, esperando interacción");
            });
        }
      }
    }

    // Intentar reproducir inmediatamente al cargar
    startAudio();

    // Si falla, reproducir con la primera interacción
    const enableAudio = function () {
      if (!audioStarted) {
        backgroundMusic
          .play()
          .then(function () {
            audioStarted = true;
            console.log("🎵 Audio iniciado con interacción del usuario");
          })
          .catch(function (e) {
            console.log("Error:", e);
          });
      }
    };

    document.body.addEventListener("click", enableAudio, { once: true });
    document.body.addEventListener("touchstart", enableAudio, { once: true });

    /**
     * Pausar/reanudar audio al cambiar de pestaña
     */
    document.addEventListener("visibilitychange", function () {
      if (audioStarted) {
        if (document.hidden) {
          // Usuario salió de la pestaña - pausar
          backgroundMusic.pause();
          console.log("⏸️ Audio pausado (pestaña oculta)");
        } else {
          // Usuario regresó a la pestaña - reanudar
          backgroundMusic
            .play()
            .then(function () {
              console.log("▶️ Audio reanudado (pestaña visible)");
            })
            .catch(function (e) {
              console.log("Error al reanudar:", e);
            });
        }
      }
    });
  }

  /**
   * Efecto de máquina de escribir para el mensaje del header
   */
  const typingMessage = document.getElementById("typingMessage");
  const messageText =
    "Solo es una forma sencilla de recordar cómo empezó todo y lo bonito que ha sido conocerte.";

  let typingTimeout = null;
  let isTyping = false;

  function typeWriter(element, text, speed = 40) {
    if (isTyping) return; // Evitar múltiples animaciones simultáneas

    isTyping = true;
    let index = 0;
    element.textContent = "";
    element.classList.remove("typing-complete");

    function type() {
      if (index < text.length) {
        const char = text.charAt(index);
        if (char === "\n") {
          element.innerHTML += "<br>";
        } else {
          element.textContent += char;
        }
        index++;
        typingTimeout = setTimeout(type, speed);
      } else {
        // Remover cursor cuando termine
        element.classList.add("typing-complete");
        isTyping = false;
      }
    }

    // Iniciar después de un pequeño delay
    setTimeout(type, 500);
  }

  // Ejecutar la animación al cargar la página
  if (typingMessage) {
    typeWriter(typingMessage, messageText);
  }

  // Detectar cuando el usuario regresa al header haciendo scroll
  let hasScrolledDown = false;

  window.addEventListener("scroll", function () {
    const scrollPosition =
      window.pageYOffset || document.documentElement.scrollTop;

    // Si el usuario ha bajado más de 200px
    if (scrollPosition > 200) {
      hasScrolledDown = true;
    }

    // Si regresa arriba después de haber bajado
    if (hasScrolledDown && scrollPosition < 100 && typingMessage) {
      hasScrolledDown = false;
      // Cancelar animación en curso si existe
      if (typingTimeout) {
        clearTimeout(typingTimeout);
        isTyping = false;
      }
      // Reiniciar la animación
      setTimeout(function () {
        typeWriter(typingMessage, messageText);
      }, 300);
    }
  });

  // Seleccionar todos los eventos de la línea del tiempo
  const timelineEvents = document.querySelectorAll(
    ".timeline__event[data-animate]"
  );

  /**
   * Opciones para el Intersection Observer
   * threshold: 0.2 significa que se activa cuando el 20% del elemento es visible
   * rootMargin: añade un margen para activar la animación un poco antes
   * Ajustado para móviles para que solo una tarjeta esté visible a la vez
   */
  const isMobile = window.innerWidth <= 640;

  const observerOptions = {
    root: null, // viewport del navegador
    rootMargin: isMobile ? "0px 0px -50% 0px" : "0px 0px -100px 0px", // más restrictivo en móvil
    threshold: isMobile ? 0.5 : 0.2, // 50% en móvil, 20% en desktop
  };

  /**
   * Callback que se ejecuta cuando un elemento entra o sale del viewport
   * Ahora también detecta cuando sale para quitarle la animación
   */
  const observerCallback = function (entries, observer) {
    entries.forEach(function (entry) {
      // Si el elemento está entrando en el viewport
      if (entry.isIntersecting) {
        // Añadir la clase que activa la animación CSS
        entry.target.classList.add("is-visible");
      } else {
        // Si el elemento sale del viewport, quitarle la clase
        // Esto permite que se anime nuevamente al volver a entrar
        entry.target.classList.remove("is-visible");
      }
    });
  };

  // Crear el observer con las opciones y el callback
  const observer = new IntersectionObserver(observerCallback, observerOptions);

  // Observar cada evento de la línea del tiempo
  timelineEvents.forEach(function (event) {
    observer.observe(event);
  });

  /**
   * Sistema de focus - detectar qué tarjeta está en el centro del viewport
   */
  function updateFocusedCard() {
    const viewportCenter = window.innerHeight / 2;
    const isMobile = window.innerWidth <= 640;
    let closestCard = null;
    let closestDistance = Infinity;

    timelineEvents.forEach(function (event) {
      const rect = event.getBoundingClientRect();
      const cardCenter = rect.top + rect.height / 2;
      const distance = Math.abs(cardCenter - viewportCenter);

      // Encontrar la tarjeta más cercana al centro
      if (
        distance < closestDistance &&
        event.classList.contains("is-visible")
      ) {
        closestDistance = distance;
        closestCard = event;
      }
    });

    // Remover focus de todas las tarjetas
    timelineEvents.forEach(function (event) {
      event.classList.remove("is-focused");
    });

    // Añadir focus solo a la tarjeta más cercana al centro
    // En móvil ser más estricto con la distancia
    const maxDistance = isMobile
      ? window.innerHeight * 0.3
      : window.innerHeight * 0.4;

    if (closestCard && closestDistance < maxDistance) {
      closestCard.classList.add("is-focused");
    }
  }

  // Actualizar el focus al hacer scroll
  let focusTimeout;
  window.addEventListener("scroll", function () {
    clearTimeout(focusTimeout);
    focusTimeout = setTimeout(updateFocusedCard, 50);
  });

  // Actualizar focus inicialmente
  setTimeout(updateFocusedCard, 500);

  /**
   * Animación suave del scroll para navegación (opcional)
   * Si en el futuro se añaden enlaces de navegación interna
   */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();
      const targetId = this.getAttribute("href");
      const targetElement = document.querySelector(targetId);

      if (targetElement) {
        targetElement.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    });
  });

  /**
   * Efecto parallax sutil en el header (opcional y muy discreto)
   */
  const header = document.querySelector(".header");

  if (header) {
    window.addEventListener("scroll", function () {
      const scrolled = window.pageYOffset;
      const rate = scrolled * 0.3; // Factor de velocidad del parallax

      // Aplicar transformación muy sutil
      header.style.transform = "translateY(" + rate + "px)";
      header.style.opacity = Math.max(0.3, 1 - scrolled / 400);
    });
  }

  /**
   * Añadir un pequeño efecto de hover a los marcadores
   * cuando el cursor está cerca de ellos
   */
  const markers = document.querySelectorAll(".timeline__marker");

  markers.forEach(function (marker) {
    marker.addEventListener("mouseenter", function () {
      this.style.transform = "translateX(-50%) scale(1.3) rotate(180deg)";
    });

    marker.addEventListener("mouseleave", function () {
      this.style.transform = "translateX(-50%) scale(1)";
    });
  });

  // Log en consola para confirmar que el script se cargó correctamente
  console.log("✨ Línea del tiempo cargada correctamente");
  console.log("📅 Eventos detectados:", timelineEvents.length);
});
