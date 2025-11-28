// Observer Pattern Implementation for Assignment Management System
  class Observer {
  notify(studentName, assignmentName, status) {

    // Use comma format only for "has been released"
    if (status === "has been released") {
      console.log(`Observer → ${studentName}, ${assignmentName} ${status}.`);
      return;
    }

    // Everything else uses: Student status Assignment
    console.log(`Observer → ${studentName} ${status} ${assignmentName}.`);
  }
}

// Assignment Class
class Assignment {
  grade;

  // status can be "released", "working", "submitted", "passed", "failed"
  constructor(name) {
    this.assignmentName = name;
    this.status = "released";
    this.grade = null;
  }

  setGrade(value) {
    this.grade = value;
    this.status = value > 50 ? "passed" : "failed";
  }

  getGrade() {
    return this.grade;
  }
}

// Student Class
class Student {
  constructor(fullName, email, observer) {
    this.fullName = fullName;
    this.email = email;
    this.observer = observer;

    this.assignmentStatuses = []; // array of Assignment objects
    this.overallGrade = 0;

    // Keep track of active timers for working() to allow early submission
    this._workTimers = new Map();
  }

  setFullName(name) {
    this.fullName = name;
  }

  setEmail(email) {
    this.email = email;
  }

  // Find assignment object by name
  _findAssignment(name) {
    return this.assignmentStatuses.find(a => a.assignmentName === name);
  }

  updateAssignmentStatus(name, grade = null) {
    let a = this._findAssignment(name);

    // If it does not exist, create it as released
    if (!a) {
      a = new Assignment(name);
      this.assignmentStatuses.push(a);
      this.observer.notify(this.fullName, name, "has been released");
      return;
    }

    // If grade provided, set grade
    if (grade !== null) {
      a.setGrade(grade);
      const statusWord = a.status === "passed" ? "has passed" : "has failed";
      this.observer.notify(this.fullName, name, statusWord);
    }
  }

  // Get current status of assignment
  getAssignmentStatus(name) {
    let a = this._findAssignment(name);
    if (!a) return "Hasn't been assigned";
    return a.status;
  }

  // Student starts the assignment
  async startWorking(name) {
    let a = this._findAssignment(name);

    if (!a) {
      // If it does not exist, create it as released
      a = new Assignment(name);
      this.assignmentStatuses.push(a);
    }

    a.status = "working";
    this.observer.notify(this.fullName, name, "is working on");

    // Wait 500ms before submitting
    const timer = setTimeout(() => {
      this.submitAssignment(name);
    }, 500);

    this._workTimers.set(name, timer);
  }

  // Student submits the assignment
  submitAssignment(name) {
    let a = this._findAssignment(name);
    if (!a) return;

    // If already submitted or graded, skip
    if (["submitted", "passed", "failed"].includes(a.status)) return;

    // Stop the working() timer if it exists
    if (this._workTimers.has(name)) {
      clearTimeout(this._workTimers.get(name));
      this._workTimers.delete(name);
    }

    a.status = "submitted";
    this.observer.notify(this.fullName, name, "has submitted");

    // Grade after 500ms
    setTimeout(() => {
      const g = Math.floor(Math.random() * 101);
      a.setGrade(g);

      const statusWord = g > 50 ? "has passed" : "has failed";
      this.observer.notify(this.fullName, name, statusWord);
    }, 500);
  }

  // Calculate overall grade as average of graded assignments
  getGrade() {
    const graded = this.assignmentStatuses.filter(a => a.getGrade() !== null);
    if (graded.length === 0) return 0;

    let avg = graded.reduce((sum, a) => sum + a.getGrade(), 0) / graded.length;
    return avg;
  }
}

// ClassList to manage multiple students
class ClassList {
  constructor(observer) {
    this.students = [];
    this.observer = observer;
  }

  // Add a new student
  addStudent(student) {
    this.students.push(student);
    console.log(`${student.fullName} has been added to the classlist.`);
  }

  // Remove a student by full name
  removeStudent(fullName) {
    this.students = this.students.filter(s => s.fullName !== fullName);
  }

  // Find a student by full name
  findStudentByName(name) {
    return this.students.find(s => s.fullName === name);
  }

  // Find all who haven't submitted
  findOutstandingAssignments(assignmentName) {
    return this.students
      .filter(s => {
        const status = s.getAssignmentStatus(assignmentName);
        return (
          status === "released" ||
          status === "working" ||
          status === "final reminder"
        );
      })
      .map(s => s.fullName);
  }

  // Release assignments to all students in parallel
  async releaseAssignmentsParallel(names) {
    const promises = names.map(name =>
      Promise.all(
        this.students.map(s => {
          s.updateAssignmentStatus(name);
          return Promise.resolve();
        })
      )
    );
    await Promise.all(promises);
  }

  // Reminder forces early submission
  sendReminder(name) {
    this.students.forEach(student => {
      const status = student.getAssignmentStatus(name);

      if (
        status === "released" ||
        status === "working"
      ) {
        // Mark as final reminder
        let a = student._findAssignment(name);
        if (a) {
          a.status = "final reminder";
          this.observer.notify(student.fullName, name, "final reminder");
        }

        // Force submission early
        student.submitAssignment(name);
      }
    });
  }
}

  // === Example Usage ===
const observer = new Observer();
const classList = new ClassList(observer);

const s1 = new Student("Alice Smith", "alice@example.com", observer);
const s2 = new Student("Bob Jones", "bob@example.com", observer);

classList.addStudent(s1);
classList.addStudent(s2);

//an example of calling startWorking and sending reminders
//timing could vary in other tests!
classList.releaseAssignmentsParallel(["A1", "A2"]).then(() => {
  s1.startWorking("A1");
  s2.startWorking("A2");

  setTimeout(() => classList.sendReminder("A1"), 200);
});