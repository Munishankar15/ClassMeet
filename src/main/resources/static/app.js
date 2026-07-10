function login() {

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    fetch("http://localhost:8080/api/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: email,
            password: password
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Invalid login");
        }
        return response.json();
    })
    .then(data => {
        // Save token in browser
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role);

        // Redirect based on role
        if (data.role === "ROLE_STAFF") {
            window.location.href = "staff.html";
        } else if (data.role === "ROLE_STUDENT") {
            window.location.href = "student.html";
        }
    })
    .catch(error => {
        document.getElementById("error").innerText =
            "Login failed. Check email or password.";
    });
}
