<%@ page contentType="text/html;charset=UTF-8" import="com.shelfsense.model.User" %>
<%  // Phase 4: restrict dashboard access without login
    User user = (User) session.getAttribute("user");
    if (user == null) { response.sendRedirect("index.jsp"); return; }
    boolean librarian = "Librarian".equals(user.getRole()); %>
<!DOCTYPE html><html><head><title>Dashboard</title></head><body>
<h1>Welcome, <%= user.getUsername() %> (<%= user.getRole() %>)</h1>
<% if (librarian) { %>
  <h2>Librarian panel</h2><p>Issue books, mark returns, remove old books, and see days issued and fines (Loan.getDaysIssued(), Loan.getFine()).</p>
<% } else { %>
  <h2>Student panel</h2><p>View the catalogue and your issued books with due dates, days issued and fines.</p>
<% } %>
<a href="logout">Log out</a>
</body></html>
