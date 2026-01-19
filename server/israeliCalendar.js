// לוח שנה ישראלי - חגים, חופשות וימים מיוחדים
// תשפ"ה - תשפ"ו (2025-2026)

export const israeliCalendar = {
  // חגים יהודיים - ימים שאין בהם משימות או משימות מופחתות
  holidays: [
    // תשפ"ה (2024-2025) - סוף השנה
    { date: '2025-03-14', name: 'פורים', type: 'holiday', noTasks: false, bonusBudget: 50 },
    { date: '2025-04-13', name: 'ערב פסח', type: 'holiday', noTasks: true },
    { date: '2025-04-14', name: 'פסח - יום א׳', type: 'holiday', noTasks: true },
    { date: '2025-04-15', name: 'פסח - יום ב׳', type: 'holiday', noTasks: true },
    { date: '2025-04-20', name: 'שביעי של פסח', type: 'holiday', noTasks: true },
    { date: '2025-05-02', name: 'יום הזיכרון', type: 'memorial', noTasks: false },
    { date: '2025-05-03', name: 'יום העצמאות', type: 'holiday', noTasks: false, bonusBudget: 30 },
    { date: '2025-05-18', name: 'ל"ג בעומר', type: 'holiday', noTasks: false },
    { date: '2025-06-02', name: 'שבועות', type: 'holiday', noTasks: true },
    
    // תשפ"ו (2025-2026)
    { date: '2025-09-23', name: 'ערב ראש השנה', type: 'holiday', noTasks: true },
    { date: '2025-09-24', name: 'ראש השנה - יום א׳', type: 'holiday', noTasks: true },
    { date: '2025-09-25', name: 'ראש השנה - יום ב׳', type: 'holiday', noTasks: true },
    { date: '2025-10-02', name: 'ערב יום כיפור', type: 'holiday', noTasks: true },
    { date: '2025-10-03', name: 'יום כיפור', type: 'holiday', noTasks: true },
    { date: '2025-10-07', name: 'ערב סוכות', type: 'holiday', noTasks: true },
    { date: '2025-10-08', name: 'סוכות - יום א׳', type: 'holiday', noTasks: true },
    { date: '2025-10-09', name: 'סוכות - חול המועד', type: 'chol_hamoed', noTasks: false, reducedTasks: true },
    { date: '2025-10-10', name: 'סוכות - חול המועד', type: 'chol_hamoed', noTasks: false, reducedTasks: true },
    { date: '2025-10-11', name: 'סוכות - חול המועד', type: 'chol_hamoed', noTasks: false, reducedTasks: true },
    { date: '2025-10-12', name: 'סוכות - חול המועד', type: 'chol_hamoed', noTasks: false, reducedTasks: true },
    { date: '2025-10-13', name: 'הושענא רבה', type: 'holiday', noTasks: false },
    { date: '2025-10-14', name: 'שמיני עצרת', type: 'holiday', noTasks: true },
    { date: '2025-10-15', name: 'שמחת תורה', type: 'holiday', noTasks: true },
    { date: '2025-12-15', name: 'חנוכה - נר א׳', type: 'holiday', noTasks: false, bonusBudget: 100 },
    { date: '2025-12-16', name: 'חנוכה - נר ב׳', type: 'holiday', noTasks: false },
    { date: '2025-12-17', name: 'חנוכה - נר ג׳', type: 'holiday', noTasks: false },
    { date: '2025-12-18', name: 'חנוכה - נר ד׳', type: 'holiday', noTasks: false },
    { date: '2025-12-19', name: 'חנוכה - נר ה׳', type: 'holiday', noTasks: false },
    { date: '2025-12-20', name: 'חנוכה - נר ו׳', type: 'holiday', noTasks: false },
    { date: '2025-12-21', name: 'חנוכה - נר ז׳', type: 'holiday', noTasks: false },
    { date: '2025-12-22', name: 'חנוכה - נר ח׳', type: 'holiday', noTasks: false },
    { date: '2026-03-03', name: 'פורים', type: 'holiday', noTasks: false, bonusBudget: 50 },
    { date: '2026-04-02', name: 'ערב פסח', type: 'holiday', noTasks: true },
    { date: '2026-04-03', name: 'פסח - יום א׳', type: 'holiday', noTasks: true },
    { date: '2026-04-04', name: 'פסח - יום ב׳', type: 'holiday', noTasks: true },
    { date: '2026-04-05', name: 'פסח - חול המועד', type: 'chol_hamoed', noTasks: false, reducedTasks: true },
    { date: '2026-04-06', name: 'פסח - חול המועד', type: 'chol_hamoed', noTasks: false, reducedTasks: true },
    { date: '2026-04-07', name: 'פסח - חול המועד', type: 'chol_hamoed', noTasks: false, reducedTasks: true },
    { date: '2026-04-08', name: 'פסח - חול המועד', type: 'chol_hamoed', noTasks: false, reducedTasks: true },
    { date: '2026-04-09', name: 'שביעי של פסח', type: 'holiday', noTasks: true },
    { date: '2026-04-21', name: 'יום הזיכרון', type: 'memorial', noTasks: false },
    { date: '2026-04-22', name: 'יום העצמאות', type: 'holiday', noTasks: false, bonusBudget: 30 },
    { date: '2026-05-07', name: 'ל"ג בעומר', type: 'holiday', noTasks: false },
    { date: '2026-05-22', name: 'שבועות', type: 'holiday', noTasks: true },
  ],

  // חופשות בית ספר
  schoolVacations: [
    // חופשת קיץ 2025
    { startDate: '2025-06-21', endDate: '2025-08-31', name: 'חופשת קיץ 2025', type: 'summer' },
    // חופשת סוכות
    { startDate: '2025-10-07', endDate: '2025-10-15', name: 'חופשת סוכות', type: 'sukkot' },
    // חופשת חנוכה
    { startDate: '2025-12-15', endDate: '2025-12-22', name: 'חופשת חנוכה', type: 'hanukkah' },
    // חופשת חורף
    { startDate: '2025-12-23', endDate: '2026-01-02', name: 'חופשת חורף', type: 'winter' },
    // חופשת פורים
    { startDate: '2026-03-02', endDate: '2026-03-04', name: 'חופשת פורים', type: 'purim' },
    // חופשת פסח
    { startDate: '2026-04-02', endDate: '2026-04-17', name: 'חופשת פסח', type: 'pesach' },
    // חופשת קיץ 2026
    { startDate: '2026-06-20', endDate: '2026-08-31', name: 'חופשת קיץ 2026', type: 'summer' },
  ],

  // משימות לפי סוג יום
  taskSets: {
    // ימי חול רגילים (א-ה) - בזמן לימודים
    weekday_school: {
      name: 'יום חול - לימודים',
      maxEarning: 50,
      dailyBonus: 10,
      tasks: [
        { title: 'התארגנות בזמן לבית ספר', baseValue: 4, partialValue: 2, category: 'morning' },
        { title: 'אחרי מקלחת: מגבת + בגדים לסל + הכל במקום', baseValue: 4, partialValue: 2, category: 'hygiene' },
        { title: 'פינוי תיק: אוכל/קופסאות + עטיפות לפח', baseValue: 4, partialValue: 2, category: 'school' },
        { title: 'תיק במקום הקבוע', baseValue: 4, partialValue: 2, category: 'organization' },
        { title: 'נעליים במקום', baseValue: 4, partialValue: 2, category: 'organization' },
        { title: 'גרביים לסל כביסה', baseValue: 4, partialValue: 2, category: 'organization' },
        { title: 'בגדים נקיים למקום (לא ערימות)', baseValue: 4, partialValue: 2, category: 'organization' },
        { title: '5 דקות איסוף חדר (רצפה פנויה)', baseValue: 4, partialValue: 2, category: 'room' },
        { title: 'קיפול 10 פריטים / 5 דק׳ קיפול', baseValue: 4, partialValue: 2, category: 'laundry' },
        { title: 'הכנסת הקיפולים לארון', baseValue: 4, partialValue: 2, category: 'laundry' },
      ]
    },

    // ימי חול בחופשה (א-ה) - פחות משימות בוקר
    weekday_vacation: {
      name: 'יום חול - חופשה',
      maxEarning: 40,
      dailyBonus: 10,
      tasks: [
        { title: 'אחרי מקלחת: מגבת + בגדים לסל + הכל במקום', baseValue: 5, partialValue: 2, category: 'hygiene' },
        { title: 'נעליים במקום', baseValue: 5, partialValue: 2, category: 'organization' },
        { title: 'גרביים לסל כביסה', baseValue: 5, partialValue: 2, category: 'organization' },
        { title: 'בגדים נקיים למקום (לא ערימות)', baseValue: 5, partialValue: 2, category: 'organization' },
        { title: '5 דקות איסוף חדר (רצפה פנויה)', baseValue: 5, partialValue: 2, category: 'room' },
        { title: 'עזרה במטלת בית אחת', baseValue: 5, partialValue: 2, category: 'help' },
      ]
    },

    // יום שישי - בזמן לימודים
    friday_school: {
      name: 'יום שישי - לימודים',
      maxEarning: 70,
      dailyBonus: 10,
      tasks: [
        { title: 'התארגנות בזמן לבית ספר', baseValue: 4, partialValue: 2, category: 'morning' },
        { title: 'פינוי תיק לסוף שבוע', baseValue: 4, partialValue: 2, category: 'school' },
        { title: 'בגדים מלוכלכים לסל', baseValue: 4, partialValue: 2, category: 'organization' },
        { title: 'נעליים וגרביים במקום', baseValue: 4, partialValue: 2, category: 'organization' },
        { title: 'עזרה בהכנות לשבת', baseValue: 4, partialValue: 2, category: 'help' },
      ],
      roomCleanup: true // מפעיל בחירת רמת סידור חדר
    },

    // יום שישי - בחופשה
    friday_vacation: {
      name: 'יום שישי - חופשה',
      maxEarning: 60,
      dailyBonus: 10,
      tasks: [
        { title: 'בגדים מלוכלכים לסל', baseValue: 5, partialValue: 2, category: 'organization' },
        { title: 'נעליים וגרביים במקום', baseValue: 5, partialValue: 2, category: 'organization' },
        { title: 'עזרה בהכנות לשבת', baseValue: 5, partialValue: 2, category: 'help' },
        { title: 'משימה נוספת לפי בקשה', baseValue: 5, partialValue: 2, category: 'help' },
      ],
      roomCleanup: true
    },

    // שבת
    saturday: {
      name: 'יום שבת',
      maxEarning: 20,
      dailyBonus: 5,
      tasks: [
        { title: 'עזרה בהכנת/פינוי ארוחה', baseValue: 5, partialValue: 2, category: 'help' },
        { title: 'סידור חדר בסיסי', baseValue: 5, partialValue: 2, category: 'room' },
        { title: 'משימה משפחתית (עזרה לפי בקשה)', baseValue: 5, partialValue: 2, category: 'family' },
      ]
    },

    // חול המועד - משימות מופחתות
    chol_hamoed: {
      name: 'חול המועד',
      maxEarning: 25,
      dailyBonus: 5,
      tasks: [
        { title: 'סידור חדר בסיסי', baseValue: 5, partialValue: 2, category: 'room' },
        { title: 'עזרה במשימה אחת', baseValue: 5, partialValue: 2, category: 'help' },
        { title: 'בגדים וגרביים למקום', baseValue: 5, partialValue: 2, category: 'organization' },
      ]
    },

    // חג - אין משימות
    holiday: {
      name: 'חג',
      maxEarning: 0,
      dailyBonus: 0,
      tasks: []
    }
  },

  // רמות סידור חדר ליום שישי
  roomCleanupLevels: [
    { level: 'small', name: 'סידור קטן', description: 'רצפה פנויה + שולחן מסודר', value: 20 },
    { level: 'medium', name: 'סידור בינוני', description: 'קטן + ארון מסודר + מיטה מוצעת', value: 30 },
    { level: 'large', name: 'סידור גדול', description: 'בינוני + ניקוי אבק + ארגון מגירות', value: 40 },
  ]
};

// פונקציות עזר

/**
 * בודק אם תאריך הוא חג
 */
function isHoliday(date) {
  const dateStr = typeof date === 'string' ? date : date.toISOString().split('T')[0];
  return israeliCalendar.holidays.find(h => h.date === dateStr);
}

/**
 * בודק אם תאריך בחופשת בית ספר
 */
function isSchoolVacation(date) {
  const dateStr = typeof date === 'string' ? date : date.toISOString().split('T')[0];
  const d = new Date(dateStr);
  
  return israeliCalendar.schoolVacations.find(v => {
    const start = new Date(v.startDate);
    const end = new Date(v.endDate);
    return d >= start && d <= end;
  });
}

/**
 * מחזיר את סוג היום ומערך המשימות המתאים
 */
function getDayType(date) {
  const dateStr = typeof date === 'string' ? date : date.toISOString().split('T')[0];
  const d = new Date(dateStr);
  const dayOfWeek = d.getDay(); // 0 = Sunday, 6 = Saturday
  
  // בדוק אם חג
  const holiday = isHoliday(dateStr);
  if (holiday) {
    if (holiday.noTasks) {
      return { type: 'holiday', taskSet: 'holiday', holiday };
    }
    if (holiday.reducedTasks) {
      return { type: 'chol_hamoed', taskSet: 'chol_hamoed', holiday };
    }
  }
  
  // בדוק אם שבת
  if (dayOfWeek === 6) {
    return { type: 'saturday', taskSet: 'saturday' };
  }
  
  // בדוק אם חופשה
  const vacation = isSchoolVacation(dateStr);
  
  // יום שישי
  if (dayOfWeek === 5) {
    return { 
      type: 'friday', 
      taskSet: vacation ? 'friday_vacation' : 'friday_school',
      vacation 
    };
  }
  
  // ימי חול (א-ה)
  return { 
    type: 'weekday', 
    taskSet: vacation ? 'weekday_vacation' : 'weekday_school',
    vacation 
  };
}

/**
 * מחזיר את המשימות ליום מסוים
 */
function getTasksForDate(date) {
  const dayInfo = getDayType(date);
  const taskSet = israeliCalendar.taskSets[dayInfo.taskSet];
  
  return {
    ...dayInfo,
    ...taskSet,
    tasks: taskSet.tasks.map((t, index) => ({
      ...t,
      sortOrder: index + 1
    }))
  };
}

/**
 * מחזיר את כל החגים והחופשות לטווח תאריכים
 */
function getSpecialDates(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  const holidays = israeliCalendar.holidays.filter(h => {
    const d = new Date(h.date);
    return d >= start && d <= end;
  });
  
  const vacations = israeliCalendar.schoolVacations.filter(v => {
    const vStart = new Date(v.startDate);
    const vEnd = new Date(v.endDate);
    return vEnd >= start && vStart <= end;
  });
  
  return { holidays, vacations };
}

export {
  isHoliday,
  isSchoolVacation,
  getDayType,
  getTasksForDate,
  getSpecialDates
};
