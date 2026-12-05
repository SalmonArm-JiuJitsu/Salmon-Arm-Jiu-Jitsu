// Rashguard Order Upload & Payment

const SHEETS_URL = "https://script.google.com/macros/s/AKfycbzLCbsIU0CO1Ib-FxO0AV0Z0-g_H13cQ4RKnWioRKJ4hsNwFrl08e5XZVKKJc6xKlRu2A/exec";

// One Square link per number of rashguards in the order.
// Each link's amount = number of rashguards x the single price, and each needs
// "Redirect to a website after checkout" turned on (same thank-you page).
const SQUARE_URLS = {
    1: "https://square.link/u/198klRKm",
    2: "https://square.link/u/Srcq2vgf",
    3: "https://square.link/u/ypshRxug",
    4: "https://square.link/u/o51qqnTs"
};

// Most rashguards in one order. Keep this in step with the links above.
const MAX_ITEMS = 4;

let itemUid = 1;   // gives every extra rashguard unique radio button names


// ---------- helpers ----------

// Makes a unique ID for each order, e.g. RG-LM3K9XQ2AB7F
function makeOrderId() {
    return "RG-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function isMissing(url) {
    return !url || url.includes("PASTE");
}

// Show / hide the student name fields inside one card
function updateWho(card) {

    const kidFields = card.querySelector(".kid-fields");
    if (!kidFields) return;

    const picked = card.querySelector('input[name^="orderFor"]:checked')?.value;
    const isChild = picked === "child";

    kidFields.classList.toggle("show", isChild);

    kidFields.querySelectorAll("input").forEach(input => {
        input.required = isChild;
    });
}

function updateAllWho() {
    document.querySelectorAll(".order-card").forEach(updateWho);
}


// ---------- extra rashguards ----------

function chip(name, value, label, required) {
    return `<label class = "chip"><input type = "radio" name = "${name}" value = "${value}" data-role = "size"${required ? " required" : ""}><span>${label}</span></label>`;
}

function extraItemHtml(n) {
    return `
        <div class = "order-card-head">
            <h2>Rashguard</h2>
        </div>

        <h3 class = "size-group-title"><span>Style</span></h3>
        <div class = "choice-grid">
            <label class = "choice">
                <input type = "radio" name = "sleeve-${n}" value = "Short Sleeve" data-role = "sleeve" required>
                <span class = "choice-body"><span class = "choice-name">Short Sleeve</span></span>
            </label>
            <label class = "choice">
                <input type = "radio" name = "sleeve-${n}" value = "Long Sleeve" data-role = "sleeve">
                <span class = "choice-body"><span class = "choice-name">Long Sleeve</span></span>
            </label>
        </div>

        <h3 class = "size-group-title"><span>Youth Size</span></h3>
        <div class = "chip-row">
            ${chip("size-" + n, "Youth Small", "Small", true)}
            ${chip("size-" + n, "Youth Medium", "Med")}
            ${chip("size-" + n, "Youth Large", "Large")}
        </div>

        <h3 class = "size-group-title"><span>Adult Size</span></h3>
        <div class = "chip-row">
            ${chip("size-" + n, "Adult XS", "XS")}
            ${chip("size-" + n, "Adult Small", "Small")}
            ${chip("size-" + n, "Adult Medium", "Med")}
            ${chip("size-" + n, "Adult Large", "Large")}
            ${chip("size-" + n, "Adult XL", "XL")}
            ${chip("size-" + n, "Adult 2XL", "2XL")}
            ${chip("size-" + n, "Adult 3XL", "3XL")}
        </div>

        <h3 class = "size-group-title"><span>Who Is It For?</span></h3>
        <div class = "choice-grid">
            <label class = "choice">
                <input type = "radio" name = "orderFor-${n}" value = "self" data-role = "orderFor" required>
                <span class = "choice-body">
                    <span class = "choice-name">Myself</span>
                    <span class = "choice-sub">The person ordering</span>
                </span>
            </label>
            <label class = "choice">
                <input type = "radio" name = "orderFor-${n}" value = "child" data-role = "orderFor">
                <span class = "choice-body">
                    <span class = "choice-name">A Student</span>
                    <span class = "choice-sub">My child / youth student</span>
                </span>
            </label>
        </div>

        <div class = "kid-fields">
            <p class = "kid-fields-title">Student's name</p>
            <div class = "field-left">
                <input type = "text" data-role = "kidFirst" placeholder = "First Name">
            </div>
            <div class = "field-right">
                <input type = "text" data-role = "kidLast" placeholder = "Last Name">
            </div>
        </div>

        <div class = "remove-wrap">
            <button type = "button" class = "remove-item">Remove This Rashguard</button>
        </div>
    `;
}

function addItem() {

    const total = document.querySelectorAll(".extra-item").length + 1;

    if (total >= MAX_ITEMS) return;

    itemUid++;

    const card = document.createElement("div");
    card.className = "order-card extra-item";
    card.innerHTML = extraItemHtml(itemUid);

    document.getElementById("extraItems").appendChild(card);

    card.querySelectorAll('input[name^="orderFor"]').forEach(radio => {
        radio.addEventListener("change", () => updateWho(card));
    });

    card.querySelector(".remove-item").addEventListener("click", () => {
        card.remove();
        refreshItems();
    });

    refreshItems();

    card.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Re-number the extra cards and update the button + count
function refreshItems() {

    const cards = document.querySelectorAll(".extra-item");

    cards.forEach((card, i) => {
        card.querySelector("h2").textContent = "Rashguard " + (i + 2);
    });

    const total = cards.length + 1;

    document.getElementById("itemCount").textContent = total > 1 ? total + " rashguards in this order" : "";
    document.getElementById("addItemButton").style.display = total >= MAX_ITEMS ? "none" : "";
}


// ---------- collect + pay ----------

function collectItems() {

    // Rashguard 1 (the main form)
    const items = [];

    const first = document.querySelector('input[name="orderFor"]:checked').value;

    items.push({
        sleeve: document.querySelector('input[name="sleeve"]:checked').value,
        size: document.querySelector('input[name="size"]:checked').value,
        orderFor: first,
        kidFirstName: first === "child" ? document.getElementById("kidFirstName").value : "",
        kidLastName: first === "child" ? document.getElementById("kidLastName").value : ""
    });

    // Extra rashguards
    document.querySelectorAll(".extra-item").forEach(card => {

        const who = card.querySelector('input[data-role="orderFor"]:checked').value;

        items.push({
            sleeve: card.querySelector('input[data-role="sleeve"]:checked').value,
            size: card.querySelector('input[data-role="size"]:checked').value,
            orderFor: who,
            kidFirstName: who === "child" ? card.querySelector('input[data-role="kidFirst"]').value : "",
            kidLastName: who === "child" ? card.querySelector('input[data-role="kidLast"]').value : ""
        });
    });

    return items;
}

async function handleRashguardPayment() {

    const form = document.getElementById("rashguardForm");

    // HTML Validation
    if (!form.checkValidity()) {

        const firstInvalid = form.querySelector(":invalid");

        if (firstInvalid) {
            firstInvalid.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }

        if (typeof form.reportValidity === "function") {
            form.reportValidity();
        }

        return;
    }

    // Phone Validation
    const phone = document.getElementById("phone");

    if (!/^\d+$/.test(phone.value)) {
        alert("Please include only numbers.");
        phone.focus();
        return;
    }

    if (phone.value.length !== 10) {
        alert("Please enter a 10-digit phone number.");
        phone.focus();
        return;
    }

    // Items + which Square link to use
    const items = collectItems();
    const squareUrl = SQUARE_URLS[items.length];

    // Don't save anything if there's no payment link for this many rashguards
    if (isMissing(squareUrl)) {
        alert("Sorry, we can't take an order with " + items.length + " rashguards yet. Please remove one or place a separate order.");
        return;
    }

    // Payload
    const orderId = makeOrderId();

    const payload = {
        formType: "rashguard",
        orderId: orderId,
        firstName: document.getElementById("firstName").value,
        lastName: document.getElementById("lastName").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        items: items
    };

    // Show loading spinner
    document.getElementById("loadingOverlay").classList.add("show");

    // Send to Google Sheets
    try {

        await fetch(SHEETS_URL, {
            method: "POST",
            body: JSON.stringify(payload)
        });

        // Remember this order so the thank-you page can mark it as returned from checkout
        try {
            localStorage.setItem("rashguardOrderId", orderId);
        }
        catch (e) {
            console.warn("Could not remember order ID", e);
        }

        window.location.href = squareUrl;

    }
    catch (err) {
        document.getElementById("loadingOverlay").classList.remove("show");

        alert("There was a problem saving your order. Please try again.");
        console.error(err);

    }
}


// ---------- start up ----------

document.addEventListener("DOMContentLoaded", () => {

    document.getElementById("payButton")?.addEventListener("click", handleRashguardPayment);
    document.getElementById("addItemButton")?.addEventListener("click", addItem);

    // Hide the spinner if the person comes back from Square
    window.addEventListener("pageshow", () => {
        document.getElementById("loadingOverlay")?.classList.remove("show");
        updateAllWho();
    });

    // Who is it for (rashguard 1)
    document.querySelectorAll('input[name="orderFor"]').forEach(radio => {
        radio.addEventListener("change", () => updateWho(radio.closest(".order-card")));
    });

    updateAllWho();
    refreshItems();

});