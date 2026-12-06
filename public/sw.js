// Service Worker des NoviDom-Kundenportals: zeigt Push-Mitteilungen.
// Der Text bleibt bewusst allgemein («Es gibt Neues»), Details nur nach Login.
self.addEventListener("push", (event) => {
  let data = { title: "NoviDom", body: "Es gibt Neues in Ihrem Kundenportal.", url: "/dashboard" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (e) {}
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/brand/app-icon-192.png",
      badge: "/brand/app-icon-192.png",
      data: { url: data.url },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/dashboard";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.includes("/dashboard") && "focus" in c) {
          c.navigate(url);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
