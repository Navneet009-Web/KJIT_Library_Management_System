<%@ page contentType="text/html;charset=UTF-8" %>
<!DOCTYPE html><html><head><title>Shelf Sense</title></head><body>
<h1>Shelf Sense - Login / Register</h1>
<% if (request.getAttribute("error") != null) { %><p style="color:red"><%= request.getAttribute("error") %></p><% } %>
<% if (request.getAttribute("ok") != null) { %><p style="color:green"><%= request.getAttribute("ok") %></p><% } %>
<h3>Login</h3>
<form method="post" action="login">
 <input name="username" placeholder="Username"> <input name="password" type="password" placeholder="Password"> <button>Login</button>
</form>
<h3>Register</h3>
<form method="post" action="register">
 <input name="username" placeholder="Username"> <input name="password" type="password" placeholder="Password">
 <select name="role"><option>MCA Student</option><option>MSc Student</option></select> <button>Register</button>
</form></body></html>
