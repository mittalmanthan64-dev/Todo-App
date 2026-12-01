(function(){
    'use strict'

    const TASKS_KEY='daylist-tasks'
    const ACTIVITY_KEY='daylist-activity'
    const STORAGE_ENABLED_KEY='daylist-storage-enabled'

    let storageEnabled = readStorageSetting()
    let today=new Date()
    today.setHours(0,0,0,0);
    let selectedDate=toDateKey(today)
    let visibleMonth = new Date(today.getFullYear(),today.getMonth(),1)
    let filter='all'
    let tasks=readStorage(TASKS_KEY);
    let activity =readStorage(ACTIVITY_KEY)
    let notified={}
    let timerInterval=null;
    let timerSeconds=25*60
    let timerMode=25

    const byId=(id)=>document.querySelector("#"+id)

    function setTheme(dark) {
    document.body.classList.toggle('dark-theme', dark);

    // Font Awesome swaps the <i> for an <svg>, so rebuild the button and let the kit re-render it.
    const button = byId('themeToggle');
    button.innerHTML = '<i class="fa-solid ' + (dark ? 'fa-sun' : 'fa-moon') + '"></i> <span>' + (dark ? 'Light' : 'Dark') + '</span>';

    try {
        window.localStorage.setItem('daylist-theme', dark ? 'dark' : 'light');
    } catch (error) {
        console.error('Could not save theme preference:', error);
    }
    }

    try {
        setTheme(window.localStorage.getItem('daylist-theme') === 'dark');
    } catch (error) {
        setTheme(false);
    }

    byId('themeToggle').addEventListener('click', () => {
        setTheme(!document.body.classList.contains('dark-theme'));
    });


    function toDateKey(date){
        return date.getFullYear() + '-'+pad(date.getMonth()+1)+ '-'+ pad(date.getDate())
    }  
    function pad(value) {
        return ('0' + value).slice(-2);
    }

    function readStorageSetting(){
        try{
            const setting=window.localStorage.getItem(STORAGE_ENABLED_KEY)
            return setting ===null|| setting === 'true'
        }catch(error){
            return true
        }
    }

    function readStorage(key){
        try{
            const value=JSON.parse(window.localStorage.getItem(key)||'[]')
            return Array.isArray(value)?value:[];
        }catch(error){
            return []
        }
    }
    
    byId('saveOnDevice').checked=storageEnabled;
    byId('saveOnDevice').addEventListener('change',()=>{
        storageEnabled=byId('saveOnDevice').checked
        try{
            window.localStorage.setItem(STORAGE_ENABLED_KEY,String(storageEnabled))
            if (storageEnabled){
                save()
                showToast('Tasks will be saved on this devicee')
            }else{
                showToast('Tasks will stay only until you refresh or close this page')
            }
        }catch(error){
            storageEnabled=true;
            byId('saveOnDevice').checked=true
            showToast("Storage is unavailable ,Saving cannot be turned off")
        }
    })
    
    function save(){
        if(!storageEnabled) return;
        try{
            window.localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
            window.localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activity.slice(-500)));
        }catch(error){
            showToast('Storage is unavailable');
        }
    }
    function showToast(message){
        const toast=byId('toast')
        toast.textContent=message
        toast.className='toast show'
        clearTimeout(showToast.timeout)
        showToast.timeout=setTimeout(()=>{
            toast.className='toast'
        })
    }

    function makeTaskFromBackup(task){
        return {
            id: task.id || String(Date.now()) + Math.random().toString(36).slice(2),
            title: task.title || '',
            notes: task.notes || '',
            date: task.date || '',
            reminder: task.reminder || '',
            priority: task.priority || 'normal',
            category: task.category || 'Personal',
            repeat: task.repeat || 'none',
            completed: !!task.completed,
            completedAt: task.completedAt || null,
            created: task.created || Date.now(),
            myDay: !!task.myDay,
            subtasks: Array.isArray(task.subtasks) ? task.subtasks : []
        };
    }
    function makeActivityFromBackup(item){
        const activityDate=item.date|| toDateKey(new Date(item.at ||Date.now()))

        return{
            title:item.text||item.title||"Task",
            action:item.type||'updated',date:activityDate,time:time.at||Date.now()
        }
    }
    
    function formatDate(key,options){

        if(!key) return "No Date";
        const parts=key.split('-')
        return new Date(+parts[0], +parts[1] - 1, +parts[2]).toLocaleDateString(undefined, options || {
            month: 'short', day: 'numeric', year: 'numeric'
        });
    }
    function addActivity(task,action){
        activity.push({
            title:task.title,
            action:action,
            date:toDateKey(new Date()),time:Date.now()

        })
    }
    function pendingTasks() {
        return tasks.filter(task => !task.completed);
    }

    function renderAll() {
        const pendingCount = pendingTasks().length;

        renderTasks();
        renderCalender();
        // renderDashboard();
        // renderHistory();
        // renderMyDay();
        const activeView = document.querySelector('.view.active');

        if (activeView) {
            const name = activeView.id;
            if (name === 'view-dashboard') renderDashboard();
            if (name === 'view-myday') renderMyDay();
            if (name === 'view-history') renderHistory();
        }else{

        }

        byId('navPending').textContent = pendingCount;
        byId('taskSummary').textContent = pendingCount + ' pending';
    }

    function renderTasks(){
        const query=byId('taskSearch').value.toLowerCase().trim()
        const category=byId('categoryFilter').value;
        
        const todayKey=toDateKey(today);
        const results=[];

        for(let i=0;i<tasks.length;i++){
            const task=tasks[i];
            if(task.parentId){
                continue
            }else{

            }

            const isCompleted=task.completed;
            if(filter==='pending'&& isCompleted){
                continue;
            }
            if(filter==='completed'&& !isCompleted){
                continue;
            }
            if(filter === 'overdue' && (isCompleted || !task.date || task.date >= todayKey)){
                continue;
            }

            if (query){
                const text=(task.title + ' '+(task.notes||"")).toLowerCase()

                if(text.indexOf(query)<0){
                    continue
                }
            }
            if (category !== 'all' && (task.category || 'Personal') !== category) {
                    continue;
            }
            results.push(task);
        }
        results.sort((a, b)=> {
            if (a.completed !== b.completed){
                return a.completed ? 1 : -1;
            } 

            const dateA = a.date || '9999';
            const dateB = b.date || '9999';
            if (dateA !== dateB) {
                return dateA.localeCompare(dateB);
            }
            return (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0);
        });

        const taskList = byId('taskList');
        if (results.length === 0) {
            taskList.innerHTML = '<li class="empty">No matching tasks. Try another search or add a task.</li>';
        } else {
            let html = '';
            for (let i = 0; i < results.length; i++) {
                html += renderTaskRow(results[i]);
            }
            taskList.innerHTML = html;
        }
    }

    function renderTaskRow(task) {
        const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
        const repeatLabel = task.repeat && task.repeat !== 'none' ? ' · Repeats ' + task.repeat : '';
        const reminderLabel = task.reminder ? ' · Reminder ' + task.reminder.replace('T', ' ') : '';

        const subtaskRows = subtasks.map((subtask, index) => {
            const checked = subtask.completed ? " checked" : "";
            const titleStyle = subtask.completed ? " style=\"text-decoration:line-through\"" : "";

            return '<li>' +'<input class="check sub-check" data-index="' + index + '" type="checkbox"' + checked + '>' +
                '<span' + titleStyle + '>' + subtask.title + '</span>' +
                '<button class="icon-btn sub-remove" data-index="' + index + '">×</button>' +
                '</li>';
        }).join("")

        let taskTitle = '<span class="task-title">' + task.title + '</span>';
        if (task.notes) {
            taskTitle += '<span class="task-note">' + task.notes + '</span>'
        }

        const dueDate = task.date ? 'Due ' + formatDate(task.date) : 'No due date';
        const priorityLabel = task.priority === "high" ? " · High priority" : "";
        const category = task.category || "Personal";
        const taskClass = task.completed ? "task completed" : "task"
        const isChecked = task.completed ? " checked" : ""

        return '<li class="' + taskClass + '" data-id="' + task.id + '">' +'<input class="check task-check" type="checkbox"' + isChecked + '>' +
            '<div class="task-copy">' +taskTitle +'<span class="task-meta">' + dueDate + priorityLabel + repeatLabel + reminderLabel +
            '<span class="category-tag">' + category + '</span>' +'</span>' +
                (subtaskRows ? '<ul class="subtasks">' + subtaskRows + '</ul>' : "") +
            '</div>' +
            '<div class="task-actions">' +
                '<button class="icon-btn add-subtask" title="Add a subtask">+</button>' +
                '<button class="icon-btn myday-toggle" title="Add to My Day">My Day</button>' +
                '<button class="icon-btn edit" title="Edit">Edit</button>' +
                '<button class="icon-btn delete" title="Delete">Delete</button>' +
            '</div>' +
        '</li>';
    }

    function renderCalender(){
        const year = visibleMonth.getFullYear();
        const month = visibleMonth.getMonth();
        byId('monthLabel').textContent = visibleMonth.toLocaleDateString(undefined, {
            month: 'long',
            year: 'numeric'
        });
        const firstDay = new Date(year, month, 1);
        const startDate = new Date(year, month, 1 - firstDay.getDay());
        let calendarHtml="";

        for(let dayIndex=0;dayIndex<42;dayIndex++){
            const day=new Date(startDate);
            day.setDate(startDate.getDate()+dayIndex);
            const dateKey=toDateKey(day)
            const dayClasses=["day"];
            // console.log("HIII")
            if (day.getMonth() !== month) {dayClasses.push("outside")};
            if (dateKey === toDateKey(today)) {dayClasses.push("today")};
            if (dateKey === selectedDate) {dayClasses.push("selected")};
            if (tasks.some(task => task.date === dateKey)) {
                dayClasses.push("has-task");
            }
            calendarHtml += '<button class="' + dayClasses.join(' ') +'" data-date="' + dateKey +'">' + day.getDate() + '</button>';

        }
        byId('calendarDays').innerHTML = calendarHtml;

        const selectedParts = selectedDate.split("-");
        const selectedDay = new Date(+selectedParts[0], +selectedParts[1] - 1, +selectedParts[2]);
        byId('agendaTitle').textContent = selectedDay.toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
        })
        const dayTasks = tasks.filter(task => task.date === selectedDate);
        if (!dayTasks.length) {
            byId('agenda').innerHTML = '<div class="agenda-item" style="color:var(--muted)">No tasks scheduled</div>';
            return;
        }
        byId('agenda').innerHTML = dayTasks.map(task => {
            const marker = task.completed ? 'Done ' : '';
            return '<div class="agenda-item">' + marker +
                task.title + '</div>';
        }).join("");

    }
    
    function renderDashboard(){
        const pending = pendingTasks();
        const complete = tasks.filter(task => task.completed);
        const overdue = tasks.filter(task => !task.completed && task.date && task.date < toDateKey(today));

        byId('statAll').textContent = tasks.length;
        byId('statAll').closest('.stat').classList.toggle('void', !tasks.length);
        byId('statPending').textContent = pending.length;
        byId('statPending').closest('.stat').classList.toggle('void', !pending.length);
        byId('statDone').textContent = complete.length;
        byId('statDone').closest('.stat').classList.toggle('void', !complete.length);
        byId('statOverdue').textContent = overdue.length;
        byId('statOverdue').closest('.stat').classList.toggle('void', !overdue.length);

        const completionPercent=tasks.length?Math.round(complete.length/tasks.length*100):0
        byId('doneCaption').textContent = tasks.length ? completionPercent + '% of all tasks' : 'Nothing completed yet';

        const totalTasks = tasks.length;
        const completedCount = complete.length;
        const progressPercent = totalTasks ? Math.round(completedCount / totalTasks * 100) : 0;
        byId('progressValue').textContent = progressPercent + '%';
        byId('progressCaption').textContent = completedCount + ' of ' + totalTasks + ' tasks completed';
        byId('progressRing').style.setProperty('--p', progressPercent + '%');

        const completedDates = {};
        activity.forEach(item => {
            if (item.action && item.action.indexOf('completed') === 0 && item.date) {
                completedDates[item.date] = true;
            }
        });

        let streak=0;
        let streakDate=new Date(today)
        if(!completedDates[toDateKey(streakDate)]){
            streakDate.setDate(streakDate.getDate()-1)
        }
        while (completedDates[toDateKey(streakDate)] && streak < 366) {
            streak += 1;
            streakDate.setDate(streakDate.getDate() - 1);
        }
        byId('streakValue').textContent = streak + ' day streak';

        const priorityCounts={high:0,normal:0,low:0}
        tasks.forEach(task=>{
            if(task.completed){
                return
            }
            const priority =task.priority ==='high'?'high':task.priority==='low'?'low':'normal'
            priorityCounts[priority]+=1
        })
        const largestPriorityCount=Math.max(1,priorityCounts.high,priorityCounts.normal,priorityCounts.low)
        const pendingCount=pending.length
        byId('priorityTotal').textContent = pendingCount + (pendingCount === 1 ? ' task' : ' tasks');
        ['high', 'normal', 'low'].forEach(priority => {
                const label = priority.charAt(0).toUpperCase() + priority.slice(1);
                byId('priority' + label + 'Count').textContent = priorityCounts[priority];
                byId('priority' + label + 'Fill').style.width = (priorityCounts[priority] / largestPriorityCount * 100) + '%';
        });

        byId('greeting').textContent = 'Good Day';
            byId('welcomeDate').textContent = today.toLocaleDateString(undefined, {
                weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
        });
        byId('topDate').textContent = formatDate(toDateKey(today), {
                month: 'short', day: 'numeric'
        });
        byId('dashToday').textContent = pendingTasks().length + ' tasks to do';

        const focus = tasks.filter(task => task.date === toDateKey(today) && !task.completed);
        byId('focusList').innerHTML = focus.length ? focus.map(task => {
                return '<div class="focus-row">' +
                    '<input class="check dash-check" data-id="' + task.id + '" type="checkbox">' +
                    '<span class="focus-name">' + task.title + '</span>' +
                    '<span class="focus-date">' + (task.category || '') + '</span>' +
                    '</div>'
        }).join('') : '';
        const upcoming = tasks
                .filter(task => !task.completed && task.date &&
                    (task.date > toDateKey(today) || (task.reminder && task.date >= toDateKey(today))))
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(0, 4);
        byId('upcomingList').innerHTML = upcoming.length ? upcoming.map(task => {
                return '<div class="focus-row">' +
                    '<span class="agenda-dot" style="width:7px;height:7px;border-radius:50%;background:e18b5c"></span>' +
                    '<span class="focus-name">' + task.title + '</span>' +
                    '<span class="focus-date">' + formatDate(task.date, {
                        month: 'short', day: 'numeric'
                    }) + (task.reminder ? ' · Reminder ' + task.reminder.replace('T', ' ') : '') + '</span>' +
                    '</div>';
        }).join('') : '';
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - ((today.getDay() + 6) % 7));
        let chart = '';
        let agenda = '';
        for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
                const day = new Date(startOfWeek);
                day.setDate(startOfWeek.getDate() + dayIndex);
                const key = toDateKey(day);
                const count = activity.filter(item =>
                    item.action && item.action.indexOf('completed') === 0 && item.date === key
                ).length;
                chart += '<div class="week-col ' + (key === toDateKey(today) ? 'today' : '') + '">' +
                    '<span class="week-num">' + count + '</span>' +
                    '<div class="week-bar" style="height:' + Math.max(4, Math.min(75, count * 18)) + 'px"></div>' +
                    '<span class="week-day">' + day.toLocaleDateString(undefined, {
                        weekday: 'short'
                    }).slice(0, 2) + '</span>' +
                    '</div>';
                const scheduled = tasks.filter(task => task.date === key);
                if (scheduled.length) {
                    agenda += '<div class="week-row"><strong>' + day.toLocaleDateString(undefined, {
                        weekday: 'short'
                    }) + '</strong><span>' + scheduled.map(task =>
                        task.title
                    ).join(', ') + '</span></div>';
                }
        }
        byId('weekSummary').innerHTML = chart;
        byId('weekAgenda').innerHTML = agenda || '';
    }

    function renderMyDay(){
        byId('myDayDate').textContent=formatDate(toDateKey(today),{
            weekday:'short',month:'short',day:'numeric'
        })
        const todaysTasks=tasks.filter(task=>!task.completed&&(task.myDay||task.date===toDateKey(today)))
        byId('myDayList').innerHTML = todaysTasks.length ? todaysTasks.map(task => {
            return '<div class="focus-row">' +
                '<input class="check myday-check" data-id="' + task.id + '" type="checkbox">' +
                '<span class="focus-name">' + task.title + '</span>' +
                '<span class="focus-date">' + (task.category || 'Personal') + '</span>' +
                '</div>';
        }).join('') : '';

    }
    
    function renderHistory(){
        const search=(byId('historySearch').value||'').toLowerCase();
        const records=activity.filter(item=>!search||item.title.toLowerCase().indexOf(search)>=0);
        records.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.time-a.time)
        const groups={}
        records.forEach(item=>{
            const key=item.date||toDateKey(today);
            (groups[key]||(groups[key]=[])).push(item);
        })
        byId('historyList').innerHTML = records.length ? Object.keys(groups).sort().reverse().map(key => {
            return '<div class="history-day"><h3>' + formatDate(key, {
                weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
            }) + '</h3>' + groups[key].map(item => {
                return '<div class="hist-item">' +
                        '<span>' + item.title + '</span>' +
                        '<span class="hist-status">' + item.action + '</span>' +
                    '</div>';
            }).join('') + '</div>';
        }).join('') : '';
    }
    function switchView(name) {
        document.querySelectorAll('.view').forEach(view => {
            const isActive = view.id === 'view-' + name;
            view.classList.toggle('active', isActive);
            view.hidden = !isActive;
        });
        document.querySelectorAll('.nav').forEach(button => {
            button.classList.toggle('nav-active', button.getAttribute('data-view') === name && name !== 'dashboard');
        });
        renderAll();
    }
    document.querySelector('.sidebar').addEventListener('click', event => {
        const button = event.target.closest('[data-view]');
        if (button) {
            switchView(button.getAttribute('data-view'));
        }
    });

    document.querySelector('.content').addEventListener('click', event => {
        const link = event.target.closest('[data-goto]');
        if (link) {
            switchView(link.getAttribute('data-goto'));
        }
    });

    function switchTab(tabName) {
        const focusTab = byId('tabFocus');
        const weekTab = byId('tabWeek');
        const focusPanel = byId('focusTab');
        const weekPanel = byId('weekTab');
        if (tabName === 'focus') {
            focusTab.classList.add('active');
            weekTab.classList.remove('active');
            focusPanel.hidden = false;
            weekPanel.hidden = true;
        } else {
            focusTab.classList.remove('active');
            weekTab.classList.add('active');
            focusPanel.hidden = true;
            weekPanel.hidden = false;
        }
    }

    function nextRepeatDate(task) {
        if (!task.date || !task.repeat || task.repeat === 'none') return null;
        const parts = task.date.split('-');
        const next = new Date(+parts[0], +parts[1] - 1, +parts[2]);
        if (task.repeat === 'daily') next.setDate(next.getDate() + 1);
        if (task.repeat === 'weekly') next.setDate(next.getDate() + 7);
        if (task.repeat === 'monthly') next.setMonth(next.getMonth() + 1);
        return toDateKey(next);
    }

    function toggleTask(task) {
        if (!task) return;
        if (!task.completed && task.repeat && task.repeat !== 'none') {
            const nextDate = nextRepeatDate(task);
            addActivity(task, 'completed · next ' + formatDate(nextDate));
            task.date = nextDate;
            task.reminder = '';
            task.completed = false;
            task.completedAt = Date.now();
            showToast('Done - next repeat scheduled');
        } else {
            task.completed = !task.completed;
            task.completedAt = task.completed ? Date.now() : null;
            addActivity(task, task.completed ? 'completed' : 'reopened');
            showToast(task.completed ? 'Task completed' : 'Task reopened');
        }
        save();
        renderAll();
    }

    document.querySelector('.tabbar').addEventListener('click', event => {
        const btn = event.target.closest('.tab-btn');
        if (btn) switchTab(btn.getAttribute('data-tab'));
    });

    byId('addForm').addEventListener('submit', event => {
        event.preventDefault();
        const title = byId('taskInput').value.trim();
        if (!title) return;
        const task = {
            id: String(Date.now()) + Math.random().toString(36).slice(2),
            title: title,
            date: byId('dateInput').value || selectedDate,
            reminder: byId('reminderInput').value || '',
            notes: byId('notesInput').value.trim(),
            priority: byId('priorityInput').value,
            category: byId('categoryInput').value,
            repeat: byId('repeatInput').value,
            completed: false,
            completedAt: null,
            created: Date.now(),
            myDay: false,
            subtasks: []
        };
        tasks.push(task);
        addActivity(task, 'added');
        save();
        byId('taskInput').value = '';
        byId('reminderInput').value = '';
        byId('notesInput').value = '';
        renderAll();
        showToast('Task added');
    });

    document.querySelector('.filterbar').addEventListener('click', event => {
        const button = event.target.closest('[data-filter]');
        if (!button) return;
        filter = button.getAttribute('data-filter');
        document.querySelectorAll('.filterbar .filter').forEach(item => {
            item.classList.toggle('active', item === button);
        });
        renderTasks();
    });

    byId('taskSearch').addEventListener('input', renderTasks);
    byId('categoryFilter').addEventListener('change', renderTasks);
    byId('historySearch').addEventListener('input', renderHistory);

    byId('taskList').addEventListener('change', event => {
        const row = event.target.closest('.task');
        if (!row) return;
        const task = tasks.find(item => item.id === row.getAttribute('data-id'));
        if (event.target.classList.contains('task-check')) toggleTask(task);
        if (event.target.classList.contains('sub-check') && task) {
            const subtask = task.subtasks[+event.target.getAttribute('data-index')];
            subtask.completed = event.target.checked;
            addActivity(task, 'subtask updated');
            save();
            renderAll();
        }
    });

    byId('myDayList').addEventListener('change', event => {
        if (!event.target.classList.contains('myday-check')) return;
        const task = tasks.find(item => item.id === event.target.getAttribute('data-id'));
        toggleTask(task);
    });

    byId('focusList').addEventListener('change', event => {
        if (!event.target.classList.contains('dash-check')) return;
        const task = tasks.find(item => item.id === event.target.getAttribute('data-id'));
        toggleTask(task);
    });

    byId('taskList').addEventListener('click', event => {
        const row = event.target.closest('.task');
        if (!row) return;
        const task = tasks.find(item => item.id === row.getAttribute('data-id'));
        if (!task) return;
        if (event.target.closest('.add-subtask')) {
            const title = window.prompt('Subtask name:');
            if (title && title.trim()) {
                if (!Array.isArray(task.subtasks)) task.subtasks = [];
                task.subtasks.push({
                    title: title.trim(),
                    completed: false
                });
                addActivity(task, 'subtask added');
                save();
                renderAll();
            }
        } else if (event.target.closest('.sub-remove')) {
            task.subtasks.splice(+event.target.getAttribute('data-index'), 1);
            save();
            renderAll();
        } else if (event.target.closest('.myday-toggle')) {
            task.myDay = !task.myDay;
            save();
            renderAll();
            showToast(task.myDay ? 'Added to My Day' : 'Removed from My Day');
        } else if (event.target.closest('.edit')) {
            const title = window.prompt('Edit task name:', task.title);
            if (title && title.trim()) {
                task.title = title.trim();
                addActivity(task, 'edited');
                save();
                renderAll();
            }
        } else if (event.target.closest('.delete')) {
            if (window.confirm('Delete this task?')) {
                addActivity(task, 'deleted');
                tasks = tasks.filter(item => item.id !== task.id);
                save();
                renderAll();
                showToast('Task deleted');
            }
        }
    });

    byId('suggestTasks').addEventListener('click', () => {
        const candidates = tasks
            .filter(task => !task.completed && !task.myDay)
            .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
            .slice(0, 3);
        candidates.forEach(task => task.myDay = true);
        save();
        renderAll();
        showToast(candidates.length ? candidates.length + ' suggestions added' : 'No pending tasks to suggest');
    });

    byId('calendarDays').addEventListener('click', event => {
        const button = event.target.closest('[data-date]');
        if (!button) return;
        selectedDate = button.getAttribute('data-date');
        const parts = selectedDate.split('-');
        visibleMonth = new Date(+parts[0], +parts[1] - 1, 1);
        renderCalendar();
    });

    byId('prevMonth').addEventListener('click', () => {
        visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
        renderCalendar();
    });

    byId('nextMonth').addEventListener('click', () => {
        visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
        renderCalendar();
    });

    byId('enableAlerts').addEventListener('click', () => {
        if (!('Notification' in window)) {
            showToast('Notifications are not supported in this browser');
            return;
        }
        Notification.requestPermission().then(permission => {
            showToast(permission === 'granted' ? 'Alerts enabled while this page is open' : 'Allow notifications in browser settings');
        });
    });

    byId('exportData').addEventListener('click', () => {
        const backup = {
            app: 'Daylist',
            version: 1,
            exportedAt: new Date().toISOString(),
            tasks: tasks,
            activity: activity
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], {
            type: 'application/json'
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'daylist-backup-' + toDateKey(new Date()) + '.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    byId('importData').addEventListener('change', event => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const backup = JSON.parse(reader.result);
                const incomingTasks = Array.isArray(backup) ? backup : backup.tasks;
                if (!Array.isArray(incomingTasks) || !incomingTasks.every(task =>
                    task && (typeof task.title === 'string' || typeof task.text === 'string')
                )) throw new Error('Invalid backup');
                if (!window.confirm('Replace your current tasks with ' + incomingTasks.length + ' tasks from this backup?')) return;
                tasks = incomingTasks.map(makeTaskFromBackup);
                if (Array.isArray(backup.activity)) {
                    activity = backup.activity;
                } else if (Array.isArray(backup.log)) {
                    activity = backup.log.map(makeActivityFromBackup);
                }
                save();
                renderAll();
                showToast('Backup restored');
            } catch (error) {
                showToast('That file is not a valid Daylist backup');
            }
            event.target.value = '';
        };
        reader.readAsText(file);
    });

    document.querySelectorAll('.timer-mode [data-minutes]').forEach(button => {
        button.addEventListener('click', () => {
            stopTimer();
            timerMode = +button.getAttribute('data-minutes');
            timerSeconds = timerMode * 60;
            document.querySelectorAll('.timer-mode .filter').forEach(item => {
                item.classList.toggle('active', item === button);
            });
            updateTimerDisplay();
        });
    });

    function updateTimerDisplay() {
        byId('timerDisplay').textContent = pad(Math.floor(timerSeconds / 60)) + ':' + pad(timerSeconds % 60);
    }

    function stopTimer() {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = null;
        byId('timerStart').textContent = 'Start';
    }

    byId('timerStart').addEventListener('click', () => {
        if (timerInterval) {
            stopTimer();
            return;
        }
        byId('timerStart').textContent = 'Pause';
        timerInterval = setInterval(() => {
            timerSeconds -= 1;
            updateTimerDisplay();
            if (timerSeconds <= 0) {
                stopTimer();
                const timerMessage = timerMode === 25
                    ? 'Focus session complete - take a short break.'
                    : 'Break complete - ready for another focus session?';
                byId('timerCaption').textContent = timerMessage;
                showToast('Timer complete');
            }
        }, 1000);
    });

    byId('timerReset').addEventListener('click', () => {
        stopTimer();
        timerSeconds = timerMode * 60;
        updateTimerDisplay();
    });

    function checkReminders() {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        const now = Date.now();
        tasks.forEach(task => {
            const reminderTime = task.reminder ? new Date(task.reminder).getTime() : 0;
            if (reminderTime && reminderTime <= now && !task.completed && !notified[task.id]) {
                notified[task.id] = true;
                try {
                    new Notification('Daylist reminder', { body: task.title });
                } catch (error) {
                    showToast('Reminder: ' + task.title);
                }
            }
        });
    }

    setInterval(checkReminders, 30000);
    renderAll();
}());