// Global State - Student data okkoma methana
let students = []; // Array of student objects

// Subjects list
const SUBJECTS = ['Physics', 'Maths', 'ICT', 'English'];
const TERMS = ['term1', 'term2', 'term3'];

// DOM Elements
const tabs = document.querySelectorAll('.tab');
const tabContents = document.querySelectorAll('.tab-content');

// 1. Tab Switching Logic
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const targetTab = tab.dataset.tab;

        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        tabContents.forEach(content => {
            content.classList.remove('active');
            if (content.id === targetTab) content.classList.add('active');
        });

        // Tab ekata adala data load karanawa
        if (targetTab === 'enterMarks' || targetTab === 'reportCard') {
            updateStudentDropdowns();
        }
        if (targetTab === 'viewResults') {
            calculateAndDisplayResults();
        }
    });
});

// 2. Load Data from LocalStorage
function loadStudents() {
    const saved = localStorage.getItem('class40Students');
    if (saved) {
        students = JSON.parse(saved);
        updateStudentCount();
        renderStudentList();
    }
}

// 3. Save Data to LocalStorage
function saveStudents() {
    localStorage.setItem('class40Students', JSON.stringify(students));
}

// 4. Add Student - JS Object create karanawa
document.getElementById('studentForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const rollNo = parseInt(document.getElementById('rollNo').value);
    const name = document.getElementById('studentName').value.trim();

    // Validation: Roll no already exists da?
    if (students.find(s => s.rollNo === rollNo)) {
        alert('Roll No ' + rollNo + ' already exists!');
        return;
    }

    // Validation: 40 students limit
    if (students.length >= 40) {
        alert('Maximum 40 students allowed!');
        return;
    }

    // Student object ekak hadanawa
    const student = {
        rollNo: rollNo,
        name: name,
        marks: {
            term1: { Physics: null, Maths: null, ICT: null, English: null },
            term2: { Physics: null, Maths: null, ICT: null, English: null },
            term3: { Physics: null, Maths: null, ICT: null, English: null }
        }
    };

    students.push(student); // Array ekata add karanawa
    saveStudents();
    updateStudentCount();
    renderStudentList();

    document.getElementById('studentForm').reset();
    alert('Student added successfully!');
});

// 5. Update Student Count
function updateStudentCount() {
    document.getElementById('studentCount').textContent = students.length;
}

// 6. Render Student List - DOM manipulation
function renderStudentList() {
    const listEl = document.getElementById('studentList');
    listEl.innerHTML = students.map(student => `
        <div class="student-item">
            <span><strong>${student.rollNo}</strong> - ${student.name}</span>
            <button class="delete-btn" onclick="deleteStudent(${student.rollNo})">Delete</button>
        </div>
    `).join('');
}

// 7. Delete Student - Array.filter use karanawa
function deleteStudent(rollNo) {
    if (confirm('Delete this student?')) {
        students = students.filter(s => s.rollNo!== rollNo);
        saveStudents();
        updateStudentCount();
        renderStudentList();
    }
}
window.deleteStudent = deleteStudent; // Global karanawa onclick ekata

// 8. Update Student Dropdowns - Datalist walata
function updateStudentDropdowns() {
    const dropdowns = ['selectStudent', 'reportStudent'];
    dropdowns.forEach(id => {
        const select = document.getElementById(id);
        select.innerHTML = '<option value="">Select Student</option>';
        students.sort((a, b) => a.rollNo - b.rollNo).forEach(student => {
            select.innerHTML += `<option value="${student.rollNo}">${student.rollNo} - ${student.name}</option>`;
        });
    });
}

// 9. Save Marks - JS Logic wadiyenma methana
document.getElementById('marksForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const rollNo = parseInt(document.getElementById('selectStudent').value);
    const term = document.getElementById('selectTerm').value;

    if (!rollNo) {
        alert('Please select a student!');
        return;
    }

    const student = students.find(s => s.rollNo === rollNo);

    // Marks gannawa - parseInt walin number ekata convert karanawa
    student.marks[term].Physics = parseInt(document.getElementById('physics').value);
    student.marks[term].Maths = parseInt(document.getElementById('maths').value);
    student.marks[term].ICT = parseInt(document.getElementById('ict').value);
    student.marks[term].English = parseInt(document.getElementById('english').value);

    // Validation
    for (let subject of SUBJECTS) {
        if (student.marks[term][subject] < 0 || student.marks[term][subject] > 100) {
            alert(`${subject} marks must be between 0-100!`);
            return;
        }
    }

    saveStudents();
    alert('Marks saved successfully!');
    document.getElementById('marksForm').reset();
});

// 10. Calculate Results - Complex JS Logic
function calculateStudentResults(student, termFilter) {
    let totalMarks = 0;
    let subjectsCount = 0;
    let subjectMarks = {};

    // Term filter anuwa marks gannawa
    TERMS.forEach(term => {
        if (termFilter === 'all' || termFilter === term) {
            SUBJECTS.forEach(subject => {
                const mark = student.marks[term][subject];
                if (mark!== null) {
                    if (!subjectMarks[subject]) subjectMarks[subject] = [];
                    subjectMarks[subject].push(mark);
                }
            });
        }
    });

    // Average per subject gananawa
    const avgMarks = {};
    SUBJECTS.forEach(subject => {
        if (subjectMarks[subject] && subjectMarks[subject].length > 0) {
            const sum = subjectMarks[subject].reduce((a, b) => a + b, 0);
            avgMarks[subject] = Math.round(sum / subjectMarks[subject].length);
            totalMarks += avgMarks[subject];
            subjectsCount++;
        } else {
            avgMarks[subject] = null;
        }
    });

    const average = subjectsCount > 0? (totalMarks / subjectsCount).toFixed(2) : 0;

    // Grade calculate
    function getGrade(avg) {
        if (avg >= 75) return 'A';
        if (avg >= 65) return 'B';
        if (avg >= 55) return 'C';
        if (avg >= 35) return 'S';
        return 'W';
    }

    return {
        total: totalMarks,
        average: parseFloat(average),
        grade: getGrade(average),
        subjectMarks: avgMarks
    };
}

// 11. Calculate and Display Results - Sorting, Ranking
function calculateAndDisplayResults() {
    const termFilter = document.getElementById('filterTerm').value;
    const searchQuery = document.getElementById('searchStudent').value.toLowerCase();

    // Student kenata results calculate karanawa
    let results = students.map(student => {
        const calc = calculateStudentResults(student, termFilter);
        return {
           ...student,
           ...calc
        };
    });

    // Search filter
    if (searchQuery) {
        results = results.filter(s => s.name.toLowerCase().includes(searchQuery));
    }

    // Sort by average - Rank hadanna (Descending order)
    results.sort((a, b) => b.average - a.average);

    // Rank add karanawa
    results.forEach((student, index) => {
        student.rank = index + 1;
    });

    // Class statistics calculate karanawa
    const averages = results.filter(s => s.average > 0).map(s => s.average);
    const classAvg = averages.length > 0? (averages.reduce((a, b) => a + b, 0) / averages.length).toFixed(2) : 0;
    const highest = averages.length > 0? Math.max(...averages) : 0;
    const lowest = averages.length > 0? Math.min(...averages) : 0;
    const passCount = results.filter(s => s.average >= 35).length;
    const passRate = results.length > 0? ((passCount / results.length) * 100).toFixed(1) : 0;

    document.getElementById('classAverage').textContent = classAvg;
    document.getElementById('highestMark').textContent = highest;
    document.getElementById('lowestMark').textContent = lowest;
    document.getElementById('passRate').textContent = passRate + '%';

    // Table render karanawa
    renderResultsTable(results);
}

// 12. Render Results Table
function renderResultsTable(results) {
    const tbody = document.getElementById('resultsBody');

    if (results.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;">No students found</td></tr>';
        return;
    }

    tbody.innerHTML = results.map(student => {
        let rankClass = '';
        if (student.rank === 1) rankClass = 'rank-1';
        else if (student.rank === 2) rankClass = 'rank-2';
        else if (student.rank === 3) rankClass = 'rank-3';

        return `
            <tr class="${rankClass}">
                <td>${student.rank}</td>
                <td>${student.rollNo}</td>
                <td>${student.name}</td>
                <td>${student.subjectMarks.Physics?? '-'}</td>
                <td>${student.subjectMarks.Maths?? '-'}</td>
                <td>${student.subjectMarks.ICT?? '-'}</td>
                <td>${student.subjectMarks.English?? '-'}</td>
                <td>${student.total}</td>
                <td><strong>${student.average}</strong></td>
                <td><strong>${student.grade}</strong></td>
            </tr>
        `;
    }).join('');
}

// 13. Search Event
document.getElementById('searchStudent').addEventListener('input', calculateAndDisplayResults);
document.getElementById('filterTerm').addEventListener('change', calculateAndDisplayResults);

// 14. Generate Report Card
document.getElementById('generateReport').addEventListener('click', () => {
    const rollNo = parseInt(document.getElementById('reportStudent').value);
    if (!rollNo) {
        alert('Please select a student!');
        return;
    }

    const student = students.find(s => s.rollNo === rollNo);
    const results = calculateStudentResults(student, 'all');

    // Term wise data
    let reportHTML = `
        <div class="report-header">
            <h2>Student Progress Report Card</h2>
            <p><strong>Roll No:</strong> ${student.rollNo}</p>
            <p><strong>Name:</strong> ${student.name}</p>
            <p><strong>Overall Average:</strong> ${results.average} | <strong>Grade:</strong> ${results.grade} | <strong>Rank:</strong> ${getStudentRank(student)}</p>
        </div>

        <table class="report-table">
            <thead>
                <tr>
                    <th>Subject</th>
                    <th>Term 1</th>
                    <th>Term 2</th>
                    <th>Term 3</th>
                    <th>Average</th>
                </tr>
            </thead>
            <tbody>
    `;

    SUBJECTS.forEach(subject => {
        const t1 = student.marks.term1[subject]?? '-';
        const t2 = student.marks.term2[subject]?? '-';
        const t3 = student.marks.term3[subject]?? '-';
        const marks = [t1, t2, t3].filter(m => m!== '-');
        const avg = marks.length > 0? (marks.reduce((a, b) => a + b, 0) / marks.length).toFixed(1) : '-';

        reportHTML += `
            <tr>
                <td><strong>${subject}</strong></td>
                <td>${t1}</td>
                <td>${t2}</td>
                <td>${t3}</td>
                <td><strong>${avg}</strong></td>
            </tr>
        `;
    });

    reportHTML += `
            </tbody>
        </table>
        <div style="margin-top: 20px; text-align: center;">
            <button onclick="window.print()" class="btn-primary">Print Report</button>
        </div>
    `;

    document.getElementById('reportCardDisplay').innerHTML = reportHTML;
    document.getElementById('reportCardDisplay').style.display = 'block';
});

// 15. Get Student Rank Function
function getStudentRank(student) {
    const allResults = students.map(s => ({
        rollNo: s.rollNo,
        average: calculateStudentResults(s, 'all').average
    }));
    allResults.sort((a, b) => b.average - a.average);
    const index = allResults.findIndex(s => s.rollNo === student.rollNo);
    return index + 1;
}

// 16. Export Data - JSON download
document.getElementById('exportData').addEventListener('click', () => {
    const dataStr = JSON.stringify(students, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'class40_students_data.json';
    a.click();
});

// 17. Clear All Data
document.getElementById('clearData').addEventListener('click', () => {
    if (confirm('Are you sure? This will delete all 40 students data!')) {
        students = [];
        saveStudents();
        updateStudentCount();
        renderStudentList();
        alert('All data cleared!');
    }
});

// Init
loadStudents();