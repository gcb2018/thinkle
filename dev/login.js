document.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  const input = document.querySelector("input");
  const pass = input.value;
  input.value = "";
  const r = await fetch("/dev/login", {
    method: "POST",
    headers: { "X-Parent": pass, "X-Thinkle-Action": "playtest" },
  });
  if (r.ok) location.replace("/dev");
  else
    document.querySelector("p").textContent =
      r.status === 429
        ? "Try again in one minute."
        : "Check your parent password.";
};
