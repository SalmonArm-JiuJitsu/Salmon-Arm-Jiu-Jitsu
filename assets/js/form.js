// Shared by every purchase form. Load before the page's own script.

const $ = id => document.getElementById(id);

// Unique order ID, e.g. makeOrderId("RG") gives RG-LM3K9XQ2AB7F
function makeOrderId(prefix) {
    return prefix + "-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
}

// Required fields first, then 10-digit phone numbers
function checkForm(form) {

    if (!form.reportValidity()) return false;

    const bad = [...form.querySelectorAll('input[type="tel"]:enabled')]
        .find(p => p.value && !/^\d{10}$/.test(p.value));

    if (bad) {
        alert("Please enter a 10-digit phone number, numbers only.");
        bad.focus();
        return false;
    }

    return true;
}

// Send the order to an Apps Script, then go to the Square link it returns
async function sendToPayment(url, payload) {

    $("loadingOverlay").classList.add("show");

    try {
        const res = await fetch(url, { method: "POST", body: JSON.stringify(payload) });
        const out = await res.json();
        if (!out.url) throw new Error(out.error || "No payment link returned");
        window.location.href = out.url;
    } catch (err) {
        $("loadingOverlay").classList.remove("show");
        alert("There was a problem starting your payment. Please try again.");
        console.error(err);
    }
}

// Hide the spinner if the person comes back from Square
window.addEventListener("pageshow", () => {
    $("loadingOverlay")?.classList.remove("show");
});

// Capitalize the first letter of first and last names only
document.addEventListener("change", e => {
    if (e.target.matches('[data-field="firstName"], [data-field="lastName"], #parentFirstName, #parentLastName')) {
        const name = e.target.value.trim();
        e.target.value = name.charAt(0).toUpperCase() + name.slice(1);
    }
}, true);