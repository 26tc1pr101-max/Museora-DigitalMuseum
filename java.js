
function toggleMenu() {
    document.getElementById("navLinks")?.classList.toggle("show");
}

const rates = {
    adult: 1,
    student: 0.5,
    child: 0.25
};

let exhibitions = [];
let selected = null;
let visitors = 1;
let price = 0;


// LOAD XML DATA
async function loadExhibitions() {
    try {
        const response = await fetch("./exhibitions.xml");

        if (!response.ok) {
            throw new Error("XML file not found: " + response.status);
        }

        const xmlText = await response.text();
        const xml = new DOMParser().parseFromString(
            xmlText, "application/xml"
        );

        if (xml.querySelector("parsererror")) {
            throw new Error("Invalid XML format");
        }

        exhibitions = [...xml.querySelectorAll("exhibition")].map(x => ({
            id: x.getAttribute("id"),
            name: x.querySelector("name").textContent.trim(),
            category: x.querySelector("category").textContent.trim(),
            price: Number(x.querySelector("price").textContent),
            duration: x.querySelector("duration").textContent.trim(),
            description: x.querySelector("description").textContent.trim()
        }));

        if (exhibitions.length === 0) {
            throw new Error("No exhibitions inside XML");
        }

        return exhibitions;

    } catch (error) {
        console.error("XML ERROR:", error);
        return [];
    }
}


// EXHIBITION IMAGES
function getImage(category) {
    const images = {
        History: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=700",
        Art: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=700",
        Science: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=700",
        Culture: "https://images.unsplash.com/photo-1565060169194-19fabf63012a?w=700"
    };

    return images[category] || images.Art;
}


// DISPLAY EXHIBITIONS
function displayExhibitions(list) {
    const grid = document.getElementById("exhibitionGrid");

    if (!grid) return;

    if (list.length === 0) {
        grid.innerHTML = "<p>No exhibitions found.</p>";
    } else {
        grid.innerHTML = list.map(x => `
            <article class="card">
                <img src="${getImage(x.category)}"
                     alt="${x.name}"
                     onerror="this.src='https://placehold.co/700x400?text=MUSEORA'">

                <div class="card-content">
                    <h3>${x.name}</h3>
                    <p>${x.description}</p>
                    <p>Category: ${x.category}</p>
                    <p>Duration: ${x.duration}</p>
                    <p>Ticket Price: ₹${x.price}</p>
                    <a href="tickets.html" class="btn">Book Tickets</a>
                </div>
            </article>
        `).join("");
    }

    const count = document.getElementById("resultCount");

    if (count) {
        count.textContent = `${list.length} Exhibitions Found`;
    }
}


// EXHIBITION PAGE
async function exhibitionPage() {
    const grid = document.getElementById("exhibitionGrid");

    if (!grid) return;

    const list = await loadExhibitions();

    displayExhibitions(list);

    const searchInput = document.getElementById("searchInput");
    const categoryFilter = document.getElementById("categoryFilter");

    function filter() {
        const search = searchInput.value.toLowerCase();
        const category = categoryFilter.value;

        const filtered = list.filter(x =>
            x.name.toLowerCase().includes(search) &&
            (category === "all" || x.category === category)
        );

        displayExhibitions(filtered);
    }

    if (searchInput) searchInput.oninput = filter;
    if (categoryFilter) categoryFilter.onchange = filter;
}


// TICKET PAGE
async function ticketPage() {
    const form = document.getElementById("ticketForm");

    if (!form) return;

    const list = await loadExhibitions();
    const select = document.getElementById("exhibitionSelect");

    select.innerHTML = '<option value="">Select Exhibition</option>' +
        list.map(x =>
            `<option value="${x.id}">${x.name} - ₹${x.price}</option>`
        ).join("");

    function calculate() {
        selected = list.find(x => x.id === select.value) || null;

        const category = document.getElementById("ticketCategory").value;

        price = selected
            ? Math.round(selected.price * rates[category])
            : 0;

        document.getElementById("summaryExhibition").textContent =
            selected ? selected.name : "Not selected";

        document.getElementById("summaryCategory").textContent =
            category.charAt(0).toUpperCase() + category.slice(1);

        document.getElementById("summaryPrice").textContent = "₹" + price;
        document.getElementById("summaryVisitors").textContent = visitors;
        document.getElementById("visitorCount").value = visitors;
        document.getElementById("totalAmount").textContent =
            "₹" + price * visitors;
    }

    select.onchange = calculate;

    document.getElementById("ticketCategory").onchange = calculate;

    document.getElementById("increaseBtn").onclick = () => {
        if (visitors < 20) visitors++;
        calculate();
    };

    document.getElementById("decreaseBtn").onclick = () => {
        if (visitors > 1) visitors--;
        calculate();
    };

    form.onsubmit = function(e) {
        e.preventDefault();

        const message = document.getElementById("ticketMessage");

        if (!selected) {
            message.textContent = "Please select an exhibition first.";
            message.className = "message error";
            return;
        }

        const params = new URLSearchParams({
            exhibition: selected.id,
            category: document.getElementById("ticketCategory").value,
            visitors: visitors,
            price: price,
            total: price * visitors
        });

        window.location.href = "booking.html?" + params.toString();
    };

    calculate();
}


// BOOKING PAGE
async function bookingPage() {
    const form = document.getElementById("bookingForm");

    if (!form) return;

    const list = await loadExhibitions();
    const params = new URLSearchParams(window.location.search);

    const exhibition = list.find(
        x => x.id === params.get("exhibition")
    );

    const category = params.get("category");
    const count = Number(params.get("visitors"));
    const ticketPrice = Number(params.get("price"));
    const total = Number(params.get("total"));

    if (
        !exhibition ||
        !Object.hasOwn(rates, category) ||
        !Number.isInteger(count) || count < 1 || count > 20 ||
        ticketPrice !== Math.round(exhibition.price * rates[category]) ||
        total !== ticketPrice * count
    ) {
        form.style.display = "none";

        const msg = document.getElementById("bookingMessage");
        msg.textContent = "Invalid booking. Please select tickets again.";
        msg.className = "message error";
        return;
    }

    document.getElementById("bookingExhibition").textContent = exhibition.name;
    document.getElementById("bookingCategory").textContent = category.toUpperCase();
    document.getElementById("bookingVisitors").textContent = count;
    document.getElementById("bookingPrice").textContent = "₹" + ticketPrice;
    document.getElementById("bookingTotal").textContent = "₹" + total;

    const dateInput = document.getElementById("visitDate");

    const today = new Date();

    dateInput.min = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    form.onsubmit = function(e) {
        e.preventDefault();

        const name = document.getElementById("visitorName").value.trim();
        const email = document.getElementById("visitorEmail").value.trim();
        const phone = document.getElementById("visitorPhone").value.trim();
        const date = dateInput.value;
        const terms = document.getElementById("terms").checked;

        const msg = document.getElementById("bookingMessage");

        let error = "";

        if (!/^[\p{L}\s.'-]{3,60}$/u.test(name)) {
            error = "Enter a valid full name.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            error = "Enter a valid email address.";
        } else if (!/^[6-9]\d{9}$/.test(phone)) {
            error = "Enter a valid 10 digit mobile number.";
        } else if (!date || date < dateInput.min) {
            error = "Select a valid visit date.";
        } else if (!terms) {
            error = "Please accept the booking terms.";
        }

        if (error) {
            msg.textContent = error;
            msg.className = "message error";
            return;
        }

        document.getElementById("bookingReference").textContent =
            "DM" + Date.now().toString().slice(-8);

        document.getElementById("confirmationDetails").textContent =
            `Visitor: ${name} | Exhibition: ${exhibition.name} | Date: ${date} | Total: ₹${total}`;

        form.style.display = "none";
        document.getElementById("confirmation").style.display = "block";
        document.querySelector(".section-title").style.display = "none";

        document.getElementById("confirmation").scrollIntoView({
            behavior: "smooth"
        });
    };
}


// PAGE INITIALIZATION
document.addEventListener("DOMContentLoaded", function() {
    const year = document.getElementById("year");

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    exhibitionPage();
    ticketPage();
    bookingPage();
});

