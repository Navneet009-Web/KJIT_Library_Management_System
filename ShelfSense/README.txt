SHELF SENSE - HOW TO RUN
WEBSITE: open the "web" folder in VS Code, right-click index.html > Open with Live Server.
  Librarian: admin / Admin@123      Student: student1 / Student@123
  (Reset data: F12 > Application > Local Storage > Clear)
JAVA console (Phases 1-2):
  javac -d out src/com/shelfsense/model/*.java src/com/shelfsense/exception/*.java src/com/shelfsense/service/*.java src/com/shelfsense/Main.java
  java -cp out com.shelfsense.Main
JAVA web (Phase 4): needs Tomcat 10+. Compile servlets with servlet-api.jar, put classes in
  webapp/WEB-INF/classes, copy web/data/users.json to webapp/WEB-INF/users.json, deploy "webapp".
