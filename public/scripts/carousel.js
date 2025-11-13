const swiper = new Swiper('.mockup-carousel', {
    // Abilita lo scorrimento infinito
    loop: true,

    // Autoplay
    autoplay: {
    delay: 3000, // 3 secondi tra le slide
    disableOnInteraction: false, // L'autoplay non si ferma dopo l'interazione dell'utente
    },

    // Paginazione (i puntini)
    pagination: {
    el: '.swiper-pagination',
    clickable: true, // Rende i puntini cliccabili
    },

    // Frecce di navigazione
    navigation: {
    nextEl: '.swiper-button-next',
    prevEl: '.swiper-button-prev',
    },
});