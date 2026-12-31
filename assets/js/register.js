// Registration: collects everyone, then sends them to Square

// Your registration Apps Script web app URL
const SHEETS_URL = "https://script.google.com/macros/s/AKfycby1uWcy7OzwHrLkV6XGzcuIChKAdPhS9sJwkHBAwqG6rAzugfRInK6gyrIXGJma16V81w/exec";
const MAX_PEOPLE = 8;
let uid = 0;

const field = (card, name) => card.querySelector(`[data-field="${name}"]`);
const picked = (card, name) => card.querySelector(`[data-field="${name}"]:checked`)?.value || "";


// ---------- helpers ----------

function ageFrom(dob) {

    const [year, month, day] = dob.split("-").map(Number);
    const now = new Date();
    const hadBirthday = now.getMonth() + 1 > month || (now.getMonth() + 1 === month && now.getDate() >= day);

    return now.getFullYear() - year - (hadBirthday ? 0 : 1);
}

// Show or hide a section, and switch its fields off while hidden
function show(box, visible) {

    box.hidden = !visible;

    box.querySelectorAll("input").forEach(input => {
        input.disabled = !visible;
    });
}

// Show the adult or youth parts of one person, and check their age
function updateCard(card) {

    const type = picked(card, "type");

    show(card.querySelector(".person-info"), type !== "");
    card.querySelectorAll(".adult-only").forEach(box => show(box, type === "adult"));
    card.querySelectorAll(".youth-only").forEach(box => show(box, type === "youth"));
    card.querySelector(".person-title").textContent = type === "youth" ? "Child Info" : "Participant Info";

    const dob = field(card, "dob");
    let error = "";

    if (dob.value && type) {
        const age = ageFrom(dob.value);

        if (type === "adult" && age < 19) error = "Under 19: please choose Youth.";
        if (type === "youth" && age >= 19) error = "19 or older: please choose Adult.";
        if (type === "youth" && age < 6) error = "Youth classes start at age 6.";
    }

    dob.setCustomValidity(error);
}


// ---------- people ----------

// Head each card with the person's name, or their number until it's typed
function nameCards() {

    const cards = [...document.querySelectorAll(".person")];

    cards.forEach((card, i) => {
        card.querySelector(".person-head").hidden = cards.length === 1;
        card.querySelector(".person-name").textContent = field(card, "firstName").value.trim() || "Person " + (i + 1);
        card.querySelector(".remove-item").hidden = i === 0;   // the first person can't be removed
    });
}

// Parent Info only shows when a youth is being registered
function refresh() {

    const cards = [...document.querySelectorAll(".person")];
    const hasYouth = cards.some(card => picked(card, "type") === "youth");

    show($("parentInfo"), hasYouth);

    // If an adult already typed their info, copy it into Parent Info
    const adult = cards.find(card => picked(card, "type") === "adult");

    if (hasYouth && adult) {
        ["firstName", "lastName", "email", "phone"].forEach(name => {
            const parent = $("parent" + name[0].toUpperCase() + name.slice(1));
            if (!parent.value) parent.value = field(adult, name).value;
        });
    }

    nameCards();

    // Hidden until Adult or Youth is picked on the last person
    const last = cards[cards.length - 1];
    $("addPerson").hidden = picked(last, "type") === "" || cards.length >= MAX_PEOPLE;
}

function addPerson() {

    const card = $("personTemplate").content.firstElementChild.cloneNode(true);
    const number = ++uid;

    card.querySelectorAll('input[type="radio"]').forEach(radio => {
        radio.name = radio.dataset.field + number;
    });

    card.addEventListener("change", () => {
        updateCard(card);
        refresh();
    });

    card.addEventListener("input", nameCards);

    card.querySelector(".help-toggle").addEventListener("click", () => {
        card.querySelector(".help-box").classList.toggle("open");
    });

    card.querySelector(".remove-item").addEventListener("click", () => {
        card.remove();
        refresh();
    });

    $("people").appendChild(card);
    updateCard(card);
    refresh();
}


// ---------- collect + pay ----------

async function pay() {
    const form = $("registrationForm");
    document.querySelectorAll(".person").forEach(c => updateCard(c));
    if (!checkForm(form)) return;

    const cards = [...document.querySelectorAll(".person")];

    const people = cards.map(card => {
        const type = picked(card, "type");
        const isAdult = type === "adult";

        return {
            type: type,
            firstName: field(card, "firstName").value.trim(),
            lastName: field(card, "lastName").value.trim(),
            dob: field(card, "dob").value,
            classTime: picked(card, "classTime"),
            email: isAdult ? field(card, "email").value.trim() : "",
            phone: isAdult ? field(card, "phone").value : ""
        };
    });

    // The contact is the parent if there's a youth, otherwise the first adult
    const parent = {
        firstName: $("parentFirstName").value.trim(),
        lastName: $("parentLastName").value.trim(),
        email: $("parentEmail").value.trim(),
        phone: $("parentPhone").value
    };
    const contact = $("parentInfo").hidden ? people[0] : parent;

    const payload = {
        formType: "registration",
        orderId: makeOrderId("REG"),
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        phone: contact.phone,
        people: people
    };

    sendToPayment(SHEETS_URL, payload);
}

// ---------- start up ----------

document.addEventListener("DOMContentLoaded", () => {

    addPerson();

    $("addPerson").addEventListener("click", addPerson);
    $("payButton").addEventListener("click", pay);
});

// Capitalize the first letter of first and last names only
document.addEventListener("change", e => {
    if (e.target.matches('[data-field="firstName"], [data-field="lastName"], #parentFirstName, #parentLastName')) {
        const name = e.target.value.trim();
        e.target.value = name.charAt(0).toUpperCase() + name.slice(1);
    }
}, true);