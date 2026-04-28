// home/static/js/vocabulary.js

// Global functions accessible from HTML
window.showSectionsView = function() {
    sectionsView.classList.remove("hidden");
    wordsView.classList.add("hidden");
    sectionsViewBtn.classList.remove("btn-secondary");
    sectionsViewBtn.classList.add("btn-primary");
    wordsViewBtn.classList.remove("btn-primary");
    wordsViewBtn.classList.add("btn-secondary");
    currentSectionId = null;
    currentSectionName = null;
    isSectionView = false;
    fetchSections();
};

window.showAllWordsView = function() {
    showWordsView(null, "All Words");
    isSectionView = false;
};

window.showCreateSectionModal = function() {
    createSectionModal.classList.remove("hidden");
    createSectionForm.reset();
};

document.addEventListener("DOMContentLoaded", () => {
    console.log("DOM loaded, initializing vocabulary app...");
    
    // DOM elements
    const sectionsViewBtn = document.getElementById("sections-view-btn");
    const wordsViewBtn = document.getElementById("words-view-btn");
    const sectionsView = document.getElementById("sections-view");
    const wordsView = document.getElementById("words-view");
    const dailySectionsList = document.getElementById("daily-sections-list");
    const regularSectionsList = document.getElementById("regular-sections-list");
    const wordListContainer = document.getElementById("words-list");
    const currentSectionTitle = document.getElementById("current-section-title");
    const backToSectionsBtn = document.getElementById("back-to-sections");
    const searchInput = document.getElementById("search-input");
    
    // Modal elements
    const createSectionModal = document.getElementById("create-section-modal");
    const addWordModal = document.getElementById("add-word-modal");
    const meaningModal = document.getElementById("meaning-modal");
    const editSectionModal = document.getElementById("edit-section-modal");
    const modalTranslation = document.getElementById("modal-translation");
    const modalTranslationDetail = document.getElementById("modal-translation-detail");
    
    // Form elements
    const createSectionForm = document.getElementById("create-section-form");
    const addWordForm = document.getElementById("add-word-form");
    const editSectionForm = document.getElementById("edit-section-form");
    const sectionSelect = document.getElementById("section-select");
    
    // Buttons
    const addSectionBtn = document.getElementById("add-section-btn");
    const addWordBtn = document.getElementById("add-word-btn");
    const closeCreateSectionModalBtn = document.getElementById("close-create-section-modal-btn");
    const closeAddWordModalBtn = document.getElementById("close-add-word-modal-btn");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const pronounceBtn = document.getElementById("pronounce-btn");
    const closeEditModalBtn = document.getElementById("close-edit-modal-btn");
    const cancelCreateSectionBtn = document.getElementById("cancel-create-section-btn");
    const cancelAddWordBtn = document.getElementById("cancel-add-word-btn");
    const cancelEditBtn = document.getElementById("cancel-edit-btn");
    
    // Check if we have an initial section ID (from URL /sections/{id}/)
    const initialSectionId = document.getElementById("initial-section-id");
    const hasInitialSection = initialSectionId && parseInt(initialSectionId.value) > 0;
    
    // Debug: Check if elements exist
    console.log("Elements found:");
    console.log("addSectionBtn:", addSectionBtn);
    console.log("addWordBtn:", addWordBtn);
    console.log("createSectionModal:", createSectionModal);
    console.log("addWordModal:", addWordModal);
    
    // Check initial modal state
    console.log("Initial modal states:");
    console.log("createSectionModal has 'hidden' class:", createSectionModal.classList.contains("hidden"));
    console.log("addWordModal has 'hidden' class:", addWordModal.classList.contains("hidden"));
    
    // Other modal elements
    const modalWord = document.getElementById("modal-word");
    const modalMeaning = document.getElementById("modal-meaning");
    const modalExamples = document.getElementById("modal-examples");
    const modalWhenToUse = document.getElementById("modal-when-to-use");
    const modalSection = document.getElementById("modal-section");
    const editSectionName = document.getElementById("edit-section-name");
    const editSectionDescription = document.getElementById("edit-section-description");
    const editDailyCheckbox = document.getElementById("edit-daily-section-checkbox");
    
    // Loading indicator
    const loadingIndicator = document.getElementById("loading");
    
    // Message box
    const messageBox = document.getElementById("message-box");
    
    let currentSectionId = null;
    let currentSectionName = null;
    let editingSectionId = null;
    let sections = [];
    let pendingWordData = null;
    let isSectionView = false;
    let isInSharedSection = false;
    let sectionOwnerName = null;
    let lastRenderedFriendsKey = null;
    let isViewingOwnWordsInSharedSection = false;

    // Navigation
    sectionsViewBtn.addEventListener("click", () => showSectionsView());
    wordsViewBtn.addEventListener("click", () => showAllWordsView());
    backToSectionsBtn.addEventListener("click", () => showSectionsView());

    // Handle initial section from URL
    if (hasInitialSection) {
        const sectionId = parseInt(initialSectionId.value);
        fetch('/get-sections/')
            .then(res => res.json())
            .then(data => {
                const section = data.sections.find(s => s.id === sectionId);
                if (section) {
                    showWordsView(section.id, section.name, false, null, section.shared_friends || []);
                } else {
                    showSectionsView();
                }
            })
            .catch(() => showSectionsView());
    } else {
        fetchSections();
    }
    
    // Add event listeners with debug logging
    if (addSectionBtn) {
        addSectionBtn.addEventListener("click", () => {
            console.log("Add Section button clicked");
            showCreateSectionModal();
        });
    } else {
        console.error("Add Section button not found!");
    }
    
    if (addWordBtn) {
        addWordBtn.addEventListener("click", () => {
            console.log("Add Word button clicked");
            showAddWordModal();
        });
    } else {
        console.error("Add Word button not found!");
    }

    // Modal open handlers
    function showCreateSectionModal() {
        console.log("Showing create section modal");
        console.log("Before removing 'hidden':", createSectionModal.classList);
        createSectionModal.classList.remove("hidden");
        console.log("After removing 'hidden':", createSectionModal.classList);
        createSectionForm.reset();
        
        // Check if modal is visible
        setTimeout(() => {
            const isHidden = createSectionModal.classList.contains("hidden");
            const style = window.getComputedStyle(createSectionModal);
            console.log("Modal display style:", style.display);
            console.log("Modal visibility style:", style.visibility);
            console.log("Modal opacity:", style.opacity);
            console.log("Is hidden class still present?", isHidden);
        }, 100);
    }

    function showAddWordModal() {
        console.log("Showing add word modal");
        console.log("Before removing 'hidden':", addWordModal.classList);
        addWordModal.classList.remove("hidden");
        console.log("After removing 'hidden':", addWordModal.classList);
        
        // Load sections into dropdown
        loadSections();
        
        // If viewing a specific section, pre-select it
        if (currentSectionId) {
            sectionSelect.value = currentSectionId;
        }
        
        addWordForm.reset();
    }

    // Modal close handlers
    if (closeCreateSectionModalBtn) {
        closeCreateSectionModalBtn.addEventListener("click", () => {
            console.log("Close create section modal button clicked");
            createSectionModal.classList.add("hidden");
        });
    }

    if (cancelCreateSectionBtn) {
        cancelCreateSectionBtn.addEventListener("click", () => {
            console.log("Cancel create section button clicked");
            createSectionModal.classList.add("hidden");
        });
    }

    if (closeAddWordModalBtn) {
        closeAddWordModalBtn.addEventListener("click", () => {
            console.log("Close add word modal button clicked");
            addWordModal.classList.add("hidden");
        });
    }

    if (cancelAddWordBtn) {
        cancelAddWordBtn.addEventListener("click", () => {
            console.log("Cancel add word button clicked");
            addWordModal.classList.add("hidden");
        });
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener("click", () => {
            meaningModal.classList.add("hidden");
        });
    }

    // Pronounce word using Web Speech API
    console.log('pronounceBtn element:', pronounceBtn);
    if (pronounceBtn) {
        console.log('pronounceBtn found, attaching event listener');
        // Preload voices (they load asynchronously)
        let voices = [];
        const loadVoices = () => {
            voices = window.speechSynthesis.getVoices();
            console.log('Available voices:', voices.length);
        };
        loadVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }

        pronounceBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            console.log('pronounceBtn clicked');
            const word = modalWord.textContent;
            console.log('Pronounce clicked, word:', word);

            if (!word) {
                console.warn('No word to pronounce');
                return;
            }

            if (!('speechSynthesis' in window)) {
                console.warn('Speech synthesis not supported in this browser');
                showMessage('Speech not supported in this browser', 'error');
                return;
            }

            // Visual feedback
            pronounceBtn.classList.add('text-green-400');
            setTimeout(() => pronounceBtn.classList.remove('text-green-400'), 500);

            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(word);
            utterance.lang = 'en-US';
            utterance.rate = 0.9;
            utterance.pitch = 1;

            // Get fresh voices list
            const currentVoices = window.speechSynthesis.getVoices();
            console.log('Available voices count:', currentVoices.length);

            const englishVoice = currentVoices.find(v => v.lang.startsWith('en'));
            if (englishVoice) {
                utterance.voice = englishVoice;
                console.log('Using voice:', englishVoice.name);
            } else {
                console.warn('No English voice found, using default');
            }

            utterance.onstart = () => console.log('Speech started');
            utterance.onend = () => console.log('Speech ended');
            utterance.onerror = (e) => console.error('Speech error:', e);

            window.speechSynthesis.speak(utterance);
            console.log('Speech synthesis speak() called');
        });
    }

    if (closeEditModalBtn) {
        closeEditModalBtn.addEventListener("click", () => {
            editSectionModal.classList.add("hidden");
        });
    }

    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", () => {
            editSectionModal.classList.add("hidden");
        });
    }

    // Close modals when clicking outside
    createSectionModal.addEventListener("click", (e) => {
        if (e.target === createSectionModal) {
            console.log("Clicked outside create section modal");
            createSectionModal.classList.add("hidden");
        }
    });

    addWordModal.addEventListener("click", (e) => {
        if (e.target === addWordModal) {
            console.log("Clicked outside add word modal");
            addWordModal.classList.add("hidden");
        }
    });

    meaningModal.addEventListener("click", (e) => {
        if (e.target === meaningModal) {
            meaningModal.classList.add("hidden");
        }
    });

    editSectionModal.addEventListener("click", (e) => {
        if (e.target === editSectionModal) {
            editSectionModal.classList.add("hidden");
        }
    });

    const shareSectionModal = document.getElementById("share-section-modal");
    shareSectionModal.addEventListener("click", (e) => {
        if (e.target === shareSectionModal) {
            closeShareModal();
        }
    });

    document.getElementById("close-share-modal-btn").addEventListener("click", closeShareModal);
    document.getElementById("share-modal-backdrop").addEventListener("click", closeShareModal);

    function showSectionsView() {
        sectionsView.classList.remove("hidden");
        wordsView.classList.add("hidden");
        sectionsViewBtn.classList.remove("btn-secondary");
        sectionsViewBtn.classList.add("btn-primary");
        wordsViewBtn.classList.remove("btn-primary");
        wordsViewBtn.classList.add("btn-secondary");
        currentSectionId = null;
        currentSectionName = null;
        isSectionView = false;
        fetchSections();
    }

    function showAllWordsView() {
        showWordsView(null, "All Words");
        isSectionView = false;
    }

    let currentSectionOwner = null;
    let currentSharedFriends = [];
    let currentOtherFriends = [];
    
    // Cache for words data per section per owner
    const wordsCache = {};

    function showWordsView(sectionId = null, sectionName = "All Words", isShared = false, ownerName = null, otherFriends = [], owner = null) {
        // Determine new owner
        const newOwner = isShared ? ownerName : null;
        
        // For All Words (sectionId = null), always proceed even if already viewing All Words
        if (sectionId !== null && currentSectionOwner === newOwner && currentSectionId === sectionId) {
            return;
        }
        
        sectionsView.classList.add("hidden");
        wordsView.classList.remove("hidden");
        wordsViewBtn.classList.remove("btn-secondary");
        wordsViewBtn.classList.add("btn-primary");
        sectionsViewBtn.classList.remove("btn-primary");
        sectionsViewBtn.classList.add("btn-secondary");

        currentSectionId = sectionId;
        currentSectionName = sectionName;
        currentSectionOwner = newOwner;
        
        // Only set owner for shared sections
        currentSectionOwner = isShared ? ownerName : null;
        
        // Track the original owner of the shared section
        // owner is passed when entering a shared section from the sections list
        if (owner !== null) {
            sectionOwnerName = owner;
            currentOtherFriends = otherFriends || [];
            // Don't reset isViewingOwnWordsInSharedSection here
        } else if (!isShared) {
            // Left the shared section
            sectionOwnerName = null;
            currentOtherFriends = [];
            isViewingOwnWordsInSharedSection = false;
        }
        
        const currentUsername = document.getElementById('current-username')?.value;
        const isOwner = sectionOwnerName === currentUsername;
        isInSharedSection = isShared || (sectionOwnerName !== null && !isOwner);
        currentSectionTitle.textContent = sectionName + (isShared && ownerName ? ` (${ownerName})` : '');
        
        // Update test button href
        const sectionTestBtn = document.getElementById("section-test-btn");
        if (sectionId) {
            sectionTestBtn.href = `/vocabulary_quiz/${sectionId}/`;
            sectionTestBtn.classList.remove("hidden");
        } else {
            sectionTestBtn.href = "/vocabulary_quiz/";
            sectionTestBtn.classList.remove("hidden");
        }

        // Show/hide back button based on view
        if (sectionId) {
            isSectionView = true;
            backToSectionsBtn.classList.remove("hidden");
        } else {
            isSectionView = false;
            backToSectionsBtn.classList.add("hidden");
        }

        // Load shared friends for this section (show friends list for both shared sections and own shared sections)
        if (sectionId) {
            loadSharedFriendsForSection(sectionId, ownerName);
        } else {
            // Hide friends container for "All Words" view
            document.getElementById('friends-progress-container').classList.add('hidden');
            document.getElementById('friends-progress-list').innerHTML = '';
        }

        fetchWords(sectionId);
    }

    function loadSharedFriendsForSection(sectionId, currentOwnerName) {
        const friendsContainer = document.getElementById('friends-progress-container');
        const friendsList = document.getElementById('friends-progress-list');
        
        friendsContainer.classList.add('hidden');
        friendsList.innerHTML = '';
        currentSharedFriends = [];
        
        if (!sectionId) return;
        
        // Always show friends when in shared section (sectionOwnerName is set)
        // or when we have friends data from clicking "Me" in a shared section
        if (currentOtherFriends.length === 0 && !sectionOwnerName) {
            fetchAndLoadSharedFriends(sectionId, currentOwnerName);
            return;
        }
        
        // Use stored other_friends data
        renderFriendsButtons(sectionId, currentOwnerName, currentOtherFriends);
    }
    
    async function fetchAndLoadSharedFriends(sectionId, currentOwnerName) {
        try {
            const response = await fetch(`/get-friends-for-sharing/?section_id=${sectionId}`);
            const data = await response.json();
            
            // Filter friends who have this section shared with them
            const friendsWithAccess = data.friends.filter(f => f.has_shared);
            
            if (friendsWithAccess.length > 0) {
                currentOtherFriends = friendsWithAccess.map(f => ({ id: f.id, username: f.username }));
                renderFriendsButtons(sectionId, currentOwnerName, currentOtherFriends);
            }
        } catch (error) {
            console.error('Error loading shared friends:', error);
        }
    }
    
    function renderFriendsButtons(sectionId, currentOwnerName, friends) {
        const friendsContainer = document.getElementById('friends-progress-container');
        const friendsList = document.getElementById('friends-progress-list');
        
        // Generate a key for the friends list (not including currentOwner since it changes when switching views)
        const friendsKey = `${sectionId}_${friends.map(f => f.username).sort().join(',')}`;
        
        // Skip re-rendering if nothing changed
        if (lastRenderedFriendsKey === friendsKey && friendsContainer.classList.contains('hidden') === false) {
            // Just update the active states without re-rendering
            updateActiveStates(currentOwnerName, friends);
            return;
        }
        lastRenderedFriendsKey = friendsKey;
        
        friendsContainer.classList.add('hidden');
        friendsList.innerHTML = '';
        
        if (!sectionId || friends.length === 0) return;
        
        friendsContainer.classList.remove('hidden');
        
        // Always show "Me" button
        const meBtn = document.createElement('button');
        if (!currentOwnerName) {
            meBtn.className = `view-friend-progress-btn bg-green-600 text-white text-xs px-2.5 py-1 rounded-md font-medium`;
            meBtn.style.cursor = 'default';
        } else {
            meBtn.className = `view-friend-progress-btn bg-[#1a1a1a] text-gray-300 hover:bg-[#222] text-xs px-2.5 py-1 rounded-md transition-colors font-medium cursor-pointer`;
            meBtn.addEventListener('click', () => {
                if (currentSectionOwner !== null) {
                    // Mark that we're viewing our own words in a shared section
                    isViewingOwnWordsInSharedSection = true;
                    // When clicking Me in a shared section, we view our own words
                    // Pass sectionOwnerName so we're recognized as the owner
                    showWordsView(sectionId, currentSectionName, false, null, currentOtherFriends, sectionOwnerName);
                }
            });
        }
        meBtn.textContent = 'Me';
        friendsList.appendChild(meBtn);
        
        // Show all friends
        friends.forEach(friend => {
            const btn = document.createElement('button');
            const isCurrentFriend = currentOwnerName === friend.username;
            
            if (isCurrentFriend) {
                btn.className = `view-friend-progress-btn bg-white text-black text-xs px-2.5 py-1 rounded-md font-medium`;
                btn.style.cursor = 'default';
            } else {
                btn.className = `view-friend-progress-btn bg-[#1a1a1a] text-gray-300 hover:bg-[#222] text-xs px-2.5 py-1 rounded-md transition-colors font-medium cursor-pointer`;
                btn.addEventListener('click', () => {
                    showWordsView(sectionId, currentSectionName, true, friend.username, currentOtherFriends);
                });
            }
            btn.dataset.friendName = friend.username;
            btn.textContent = friend.username;
            friendsList.appendChild(btn);
        });
    }

    function updateActiveStates(currentOwnerName, friends) {
        const buttons = document.querySelectorAll('.view-friend-progress-btn');
        buttons.forEach(btn => {
            const friendName = btn.dataset.friendName;
            if (friendName === undefined) {
                // Me button
                if (!currentOwnerName) {
                    btn.className = 'view-friend-progress-btn bg-green-600 text-white text-xs px-2.5 py-1 rounded-md font-medium';
                    btn.style.cursor = 'default';
                } else {
                    btn.className = 'view-friend-progress-btn bg-[#1a1a1a] text-gray-300 hover:bg-[#222] text-xs px-2.5 py-1 rounded-md transition-colors font-medium cursor-pointer';
                    btn.style.cursor = 'pointer';
                }
            } else {
                const isCurrentFriend = currentOwnerName === friendName;
                if (isCurrentFriend) {
                    btn.className = 'view-friend-progress-btn bg-white text-black text-xs px-2.5 py-1 rounded-md font-medium';
                    btn.style.cursor = 'default';
                } else {
                    btn.className = 'view-friend-progress-btn bg-[#1a1a1a] text-gray-300 hover:bg-[#222] text-xs px-2.5 py-1 rounded-md transition-colors font-medium cursor-pointer';
                    btn.style.cursor = 'pointer';
                }
            }
        });
    }

    // Utility functions
    function getCsrfToken() {
        return document.querySelector("[name=csrfmiddlewaretoken]").value;
    }

    function showMessage(message, type) {
        messageBox.textContent = message;
        messageBox.classList.remove("hidden", "bg-green-500", "bg-red-500", "bg-yellow-500", "text-white");
        
        if (type === "success") {
            messageBox.classList.add("bg-green-900/80", "text-green-200", "border", "border-green-800");
        } else if (type === "error") {
            messageBox.classList.add("bg-red-900/80", "text-red-200", "border", "border-red-800");
        } else if (type === "warning") {
            messageBox.classList.add("bg-yellow-900/80", "text-yellow-200", "border", "border-yellow-800");
        }
        
        messageBox.classList.add("opacity-100");

        setTimeout(() => {
            messageBox.classList.remove("opacity-100");
            messageBox.classList.add("opacity-0");
            setTimeout(() => messageBox.classList.add("hidden"), 300);
        }, 3000);
    }

    // Section management
    async function fetchSections() {
        try {
            const response = await fetch("/get-sections/");
            if (!response.ok) throw new Error("Failed to fetch sections.");

            const data = await response.json();
            sections = data.sections;
            displaySections();
            attachSectionButtonListeners();
        } catch (error) {
            dailySectionsList.innerHTML = `
          <div class="col-span-full text-center text-red-400 py-8">
            <h3 class="text-lg font-semibold mb-2">Error loading sections</h3>
            <p>Please try again later.</p>
          </div>`;
            regularSectionsList.innerHTML = '';
        }
    }

function displaySections() {
    dailySectionsList.innerHTML = "";
    regularSectionsList.innerHTML = "";

    if (sections.length === 0) {
        regularSectionsList.innerHTML = `
      <div class="col-span-full text-center py-12">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 text-gray-500 mb-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
        </svg>
        <h3 class="text-xl font-semibold text-gray-300 mb-2">No sections created yet</h3>
        <p class="text-gray-500">Click "Add Section" to create your first section!</p>
      </div>`;
        return;
    }

    const dailySections = sections.filter(section => section.is_daily);
    const regularSections = sections.filter(section => !section.is_daily);

    // Add scrollable class if more than 6 daily sections
    if (dailySections.length > 6) {
        dailySectionsList.classList.add('daily-sections-scrollable');
    } else {
        dailySectionsList.classList.remove('daily-sections-scrollable');
    }

    if (dailySections.length === 0) {
        dailySectionsList.innerHTML = `
      <div class="col-span-full text-center py-8 text-gray-500">
        <p>No daily sections yet. Check "Make this a Daily Section" when creating a section.</p>
      </div>`;
    } else {
        dailySections.forEach((section) => {
            dailySectionsList.appendChild(createSectionCard(section));
        });
    }

    if (regularSections.length === 0) {
        regularSectionsList.innerHTML = `
      <div class="col-span-full text-center py-8 text-gray-500">
        <p>No regular sections yet.</p>
      </div>`;
    } else {
        regularSections.forEach((section) => {
            regularSectionsList.appendChild(createSectionCard(section));
        });
    }
    
    // Load shared sections
    loadSharedSections();
}

async function loadSharedSections() {
    try {
        const response = await fetch('/get-shared-sections/');
        const data = await response.json();
        
        const sharedSectionsList = document.getElementById('shared-sections-list');
        const noSharedSections = document.getElementById('no-shared-sections');
        
        sharedSectionsList.innerHTML = '';
        
        if (data.shared_sections.length === 0) {
            noSharedSections.classList.remove('hidden');
        } else {
            noSharedSections.classList.add('hidden');
            data.shared_sections.forEach(section => {
                const card = createSharedSectionCard(section);
                sharedSectionsList.appendChild(card);
            });
        }
    } catch (error) {
        console.error('Error loading shared sections:', error);
    }
}

function createSharedSectionCard(section) {
    const card = document.createElement('div');
    card.className = "section-card bg-[#111] border border-[#1a1a1a] rounded-lg p-4 cursor-pointer hover:bg-[#141414] transition-colors";
    
    const otherFriendsHtml = section.other_friends && section.other_friends.length > 0 
        ? `<div class="mt-2 pt-2 border-t border-[#1a1a1a]"><p class="text-gray-600 text-xs truncate">${section.other_friends.map(f => f.username).join(', ')}</p></div>` 
        : '';
    
    card.innerHTML = `
        <div class="flex justify-between items-start mb-2">
            <div class="flex items-center gap-2 min-w-0 flex-1">
                <h3 class="font-medium text-sm text-white truncate">${section.name}</h3>
                ${section.learned_count === section.word_count && section.word_count > 0 ? '<svg class="w-4 h-4 text-green-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/></svg>' : ''}
            </div>
        </div>
        <p class="text-gray-600 text-xs mb-2 truncate">${section.description || ""}</p>
        <div class="flex items-center gap-2 text-xs">
            <span class="text-gray-500">${section.word_count} words</span>
            ${section.learned_count > 0 ? `<span class="text-green-400">${section.learned_count}/${section.word_count}</span>` : ''}
            <span class="text-gray-600">by ${section.owner}</span>
        </div>
        ${otherFriendsHtml}
    `;
    
    card.dataset.otherFriends = JSON.stringify(section.other_friends || []);
    
    card.addEventListener('click', () => {
        const allFriends = [{ id: null, username: section.owner }, ...(section.other_friends || [])];
        showWordsView(section.id, section.name, true, section.owner, allFriends, section.owner);
    });
    
    return card;
}

function createSectionCard(section) {
    const sectionCard = document.createElement("a");
    sectionCard.href = `/sections/${section.id}/`;
    sectionCard.className = "section-card block bg-[#111] border border-[#1a1a1a] rounded-lg p-4 cursor-pointer hover:bg-[#141414] transition-colors";
    
    const menuId = `section-menu-${section.id}`;

    sectionCard.innerHTML = `
      <div class="flex justify-between items-start mb-2">
        <div class="flex items-center gap-2 min-w-0 flex-1">
          <h3 class="font-medium text-sm text-white truncate">${section.name}</h3>
          ${section.learned_count === section.word_count && section.word_count > 0 ? '<svg class="w-4 h-4 text-green-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/></svg>' : ''}
        </div>
        <div class="relative flex-shrink-0">
          <button class="section-menu-btn text-gray-500 hover:text-gray-300 p-1 rounded hover:bg-[#1a1a1a] transition-colors" data-section-id="${section.id}" data-menu-id="${menuId}">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"/>
            </svg>
          </button>
          <div id="${menuId}" class="section-context-menu absolute right-0 mt-1 w-36 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg z-50 hidden">
            <div class="py-1">
              <button class="edit-section-btn w-full text-left px-3 py-2 text-xs text-gray-300 hover:bg-[#222] flex items-center gap-2 transition-colors" data-section-id="${section.id}" data-section-name="${section.name}" data-section-description="${section.description || ""}" data-section-daily="${section.is_daily}">
                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                </svg>
                Edit
              </button>
              ${!section.is_default ? `
              <button class="share-section-btn w-full text-left px-3 py-2 text-xs text-gray-400 hover:bg-[#222] flex items-center gap-2 transition-colors" data-section-id="${section.id}" data-section-name="${section.name}">
                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
                </svg>
                Share
              </button>
              ` : ''}
              ${!section.is_default && !section.owner ? `
              <button class="delete-section-btn w-full text-left px-3 py-2 text-xs text-red-400 hover:bg-[#222] flex items-center gap-2 transition-colors" data-section-id="${section.id}">
                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
                Delete
              </button>
              ` : ''}
            </div>
          </div>
        </div>
      </div>
      <p class="text-gray-600 text-xs mb-2 truncate">${section.description || ""}</p>
      <div class="flex items-center gap-2 text-xs">
        <span class="text-gray-500">${section.word_count} words</span>
        ${section.learned_count > 0 ? `<span class="text-green-400">${section.learned_count}/${section.word_count}</span>` : ''}
        ${section.is_default ? '<span class="text-gray-600">Default</span>' : ''}
      </div>
      ${section.shared_friends && section.shared_friends.length > 0 ? `
      <div class="mt-2 pt-2 border-t border-[#1a1a1a]">
        <p class="text-gray-600 text-xs truncate">${section.shared_friends.map(f => f.username).join(', ')}</p>
      </div>
      ` : ''}
    `;

    // Handle menu button clicks only (anchor handles navigation)
    sectionCard.querySelector('.section-menu-btn')?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
    });

    return sectionCard;
}

function attachSectionButtonListeners() {
    // Handle three-dot menu button clicks
    document.querySelectorAll('.section-menu-btn').forEach(button => {
        button.addEventListener('click', function(event) {
            event.stopPropagation();
            
            // Find the context menu next to this button
            const contextMenu = this.nextElementSibling;
            
            // Toggle the menu
            if (contextMenu.classList.contains('hidden')) {
                // Close any other open menus first
                document.querySelectorAll('.section-context-menu').forEach(menu => {
                    menu.classList.add('hidden');
                });
                // Open this one
                contextMenu.classList.remove('hidden');
            } else {
                // Close this menu
                contextMenu.classList.add('hidden');
            }
        });
    });
    
    // Close menus when clicking anywhere else
    document.addEventListener('click', function(event) {
        if (!event.target.closest('.section-menu-btn') && !event.target.closest('.section-context-menu')) {
            document.querySelectorAll('.section-context-menu').forEach(menu => {
                menu.classList.add('hidden');
            });
        }
    });
    
    // Handle edit button
    document.querySelectorAll('.edit-section-btn').forEach(button => {
        button.addEventListener('click', function(event) {
            event.stopPropagation();
            
            editingSectionId = this.dataset.sectionId;
            editSectionName.value = this.dataset.sectionName;
            editSectionDescription.value = this.dataset.sectionDescription || "";
            
            if (editDailyCheckbox) {
                editDailyCheckbox.checked = this.dataset.sectionDaily === "true";
            }
            
            // Close menu
            this.closest('.section-context-menu').classList.add('hidden');
            editSectionModal.classList.remove("hidden");
        });
    });
    
    // Handle delete button
    document.querySelectorAll('.delete-section-btn').forEach(button => {
        button.addEventListener('click', async function(event) {
            event.stopPropagation();
            
            const sectionId = this.dataset.sectionId;
            const sectionCard = this.closest(".section-card");
            const sectionName = sectionCard.querySelector("h3").textContent;
            
            // Close menu
            this.closest('.section-context-menu').classList.add('hidden');
            
            if (confirm(`Are you sure you want to delete the section "${sectionName}"? All words will be moved to the default section.`)) {
                try {
                    const response = await fetch(`/delete-section/${sectionId}/`, {
                        method: "DELETE",
                        headers: {
                            "X-CSRFToken": getCsrfToken(),
                        },
                    });

                    const result = await response.json();

                    if (response.ok) {
                        showMessage(result.message, "success");
                        fetchSections();
                        if (currentSectionId == sectionId) {
                            showSectionsView();
                        }
                    } else {
                        showMessage(result.error, "error");
                    }
                } catch (error) {
                    showMessage("An error occurred while deleting the section.", "error");
                }
            }
        });
    });
    
    // Handle share section button
    document.querySelectorAll('.share-section-btn').forEach(button => {
        button.addEventListener('click', async function(event) {
            event.stopPropagation();
            const sectionId = this.dataset.sectionId;
            const sectionName = this.dataset.sectionName;
            
            // Close menu
            this.closest('.section-context-menu').classList.add('hidden');
            
            // Load friends and show share modal
            await loadFriendsForSharing(sectionId, sectionName);
        });
    });
}

async function loadFriendsForSharing(sectionId, sectionName) {
    try {
        const response = await fetch(`/get-friends-for-sharing/?section_id=${sectionId}`);
        const data = await response.json();
        
        const modal = document.getElementById('share-section-modal');
        const title = document.getElementById('share-section-title');
        const list = document.getElementById('share-friends-list');
        const sectionIdInput = document.getElementById('share-section-id');
        
        title.textContent = `Share "${sectionName}" with:`;
        sectionIdInput.value = sectionId;
        list.innerHTML = '';
        
        if (data.friends.length === 0) {
            list.innerHTML = '<p class="text-gray-600 text-sm text-center py-4">No friends yet</p>';
        } else {
            data.friends.forEach(friend => {
                const div = document.createElement('div');
                div.className = 'flex items-center justify-between bg-[#1a1a1a] rounded-lg p-2.5';
                div.innerHTML = `
                    <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-full bg-[#2a2a2a] flex items-center justify-center text-white text-xs font-medium">${friend.avatar}</div>
                        <span class="text-gray-200 text-sm">${friend.username}</span>
                    </div>
                    ${friend.has_shared ? `
                    <button class="unshare-friend-btn px-3 py-1 bg-red-600 hover:bg-red-500 text-white text-xs rounded-md transition-colors" data-friend-id="${friend.id}">
                        Unshare
                    </button>
                    ` : `
                    <button class="share-to-friend-btn px-3 py-1 bg-white text-black hover:bg-gray-200 text-xs rounded-md transition-colors" data-friend-id="${friend.id}">
                        Share
                    </button>
                    `}
                `;
                list.appendChild(div);
            });
            
            // Add click handlers
            setTimeout(() => {
                document.querySelectorAll('.share-to-friend-btn').forEach(btn => {
                    btn.addEventListener('click', async function() {
                        const friendId = this.dataset.friendId;
                        const currentSectionId = document.getElementById('share-section-id').value;
                        
                        try {
                            const response = await fetch('/share-section/', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrfToken() },
                                body: JSON.stringify({ section_id: currentSectionId, friend_id: friendId })
                            });
                            const result = await response.json();
                            
                            if (result.success) {
                                // Refresh the modal to update the UI
                                await loadFriendsForSharing(currentSectionId, document.getElementById('share-section-title').textContent.replace('Share "', '').replace('" with:', ''));
                                showMessage(result.message, 'success');
                            } else {
                                showMessage(result.error, 'error');
                            }
                        } catch (error) {
                            showMessage('Error sharing section', 'error');
                        }
                    });
                });
                
                document.querySelectorAll('.unshare-friend-btn').forEach(btn => {
                    btn.addEventListener('click', async function() {
                        const friendId = this.dataset.friendId;
                        const currentSectionId = document.getElementById('share-section-id').value;
                        
                        if (!confirm('Are you sure you want to unshare this section from this friend?')) {
                            return;
                        }
                        
                        try {
                            const response = await fetch('/unshare-section/', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrfToken() },
                                body: JSON.stringify({ section_id: currentSectionId, friend_id: friendId })
                            });
                            const result = await response.json();
                            
                            if (result.success) {
                                // Refresh the modal to update the UI
                                await loadFriendsForSharing(currentSectionId, document.getElementById('share-section-title').textContent.replace('Share "', '').replace('" with:', ''));
                                showMessage(result.message, 'success');
                            } else {
                                showMessage(result.error, 'error');
                            }
                        } catch (error) {
                            showMessage('Error unsharing section', 'error');
                        }
                    });
                });
            }, 100);
        }
        
        modal.classList.remove('hidden');
    } catch (error) {
        showMessage('Error loading friends', 'error');
    }
}

function closeShareModal() {
    document.getElementById('share-section-modal').classList.add('hidden');
}

async function loadSections() {
        try {
            const response = await fetch("/get-sections/");
            if (!response.ok) throw new Error("Failed to fetch sections.");

            const data = await response.json();
            sectionSelect.innerHTML =
                '<option value="">Select a section (defaults to All Words)</option>';

            data.sections.forEach((section) => {
                if (!section.is_default) {
                    const option = document.createElement("option");
                    option.value = section.id;
                    option.textContent = section.name;
                    sectionSelect.appendChild(option);
                }
            });
        } catch (error) {
            // Silently handle error
        }
    }

    // Word management
    let lastDisplayedWordsKey = null;
    
    async function fetchWords(sectionId = null) {
        // Generate cache key
        const cacheKey = `${sectionId || 'all'}_${currentSectionOwner || 'me'}`;
        
        // Check if we have cached data
        if (wordsCache[cacheKey]) {
            // If already displayed same key, just update delete button visibility
            if (lastDisplayedWordsKey === cacheKey) {
                updateDeleteButtonsVisibility();
                return;
            }
            
            // Check if this is the owner's data (Me view in shared section)
            // In this case, we just need to update delete buttons, not re-render
            if (sectionOwnerName && !currentSectionOwner && !isInSharedSection && wordsCache[cacheKey]) {
                displayWords(wordsCache[cacheKey]);
                return;
            }
            
            // Display cached words
            displayWords(wordsCache[cacheKey]);
            return;
        }
        
        try {
            let url = sectionId
                ? `/get-words/?section_id=${sectionId}`
                : "/get-words/";
            if (currentSectionOwner) {
                url += `&owner=${encodeURIComponent(currentSectionOwner)}`;
            }
            const response = await fetch(url);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || "Failed to fetch words.");
            }

            const data = await response.json();
            
            // Cache the results
            wordsCache[cacheKey] = data.words;
            
            displayWords(data.words);
        } catch (error) {
            wordListContainer.innerHTML = `
            <div class="col-span-full text-center text-red-400 py-8">
                <h3 class="text-lg font-semibold mb-2">Error loading words</h3>
                <p>${error.message}</p>
            </div>`;
        }
    }
    
    function updateDeleteButtonsVisibility() {
        const currentUsername = document.getElementById('current-username')?.value;
        const showDelete = !currentSectionOwner && (sectionOwnerName === currentUsername || !sectionOwnerName);
        document.querySelectorAll('.delete-word-btn').forEach(btn => {
            if (showDelete) {
                btn.classList.remove('hidden');
            } else {
                btn.classList.add('hidden');
            }
            btn.style.display = showDelete ? 'block' : 'none';
        });
    }

    function displayWords(words) {
        // Track what's being displayed
        const displayKey = `${currentSectionId || 'all'}_${currentSectionOwner || 'me'}`;
        lastDisplayedWordsKey = displayKey;
        
        // Update learned count display
        const learnedCountDisplay = document.getElementById('learned-count-display');
        if (words.length > 0) {
            const learnedCount = words.filter(w => w.is_learned).length;
            const ownerName = currentSectionOwner;
            if (ownerName) {
                learnedCountDisplay.textContent = `${learnedCount}/${words.length} learned by ${ownerName}`;
            } else {
                learnedCountDisplay.textContent = `${learnedCount}/${words.length} learned`;
            }
            learnedCountDisplay.classList.remove('hidden');
        } else {
            learnedCountDisplay.classList.add('hidden');
        }
        
        if (words.length === 0) {
            wordListContainer.innerHTML = `
          <div class="col-span-full flex flex-col items-center justify-center py-10 text-center">
            <p class="text-gray-500 text-sm">No words yet</p>
          </div>`;
            return;
        }

        wordListContainer.innerHTML = "";
        words.forEach((word) => {
        const wordCard = document.createElement("div");
        wordCard.className = "word-card bg-[#111] border border-[#1a1a1a] rounded-lg p-3 cursor-pointer hover:bg-[#141414] transition-colors";

        // Create display text with translation
        const displayText = word.translation ? 
            `${word.word} (${word.translation})` : 
            word.word;

        let badgeHtml = '';
        const ownerName = word.learned_owner || null;
        const ownerDisplay = ownerName ? ` by ${ownerName}` : '';
        
        if (word.is_learned) {
            // No badge in header for learned words - just show "Learned" below
        } else {
            const badges = [];
            if (word.has_green_badge) {
                badges.push('<span class="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center" title="Word → Translation"></span>');
            }
            if (word.has_yellow_badge) {
                badges.push('<span class="w-4 h-4 rounded-full bg-yellow-500 flex items-center justify-center" title="Translation → Word"></span>');
            }
            if (badges.length > 0) {
                badgeHtml = '<span class="ml-1.5 flex items-center gap-1">' + badges.join('') + '</span>';
            }
        }
        
        const currentUsername = document.getElementById('current-username')?.value;
        const showDeleteBtn = !currentSectionOwner && (sectionOwnerName === currentUsername || !sectionOwnerName);
        
        wordCard.innerHTML = `
          <div class="flex justify-between items-start mb-1.5">
            <h3 class="text-white font-medium text-sm break-words flex items-center min-w-0 flex-1">
                <span class="truncate">${word.word}</span>
                ${badgeHtml}
            </h3>
            <button class="delete-word-btn text-gray-600 hover:text-red-400 p-1 rounded flex-shrink-0" data-word-id="${word.id}" style="display: ${showDeleteBtn ? 'block' : 'none'}">
              <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
            </button>
          </div>
          <p class="text-gray-500 text-xs break-words line-clamp-2">${word.meaning}</p>
          ${word.is_learned ? `
          <div class="mt-2 pt-1.5 border-t border-[#1a1a1a] flex items-center gap-1">
            <span class="w-3 h-3 rounded-full bg-green-500 flex items-center justify-center">
                <svg class="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
            </span>
            <span class="text-green-400 text-[10px] font-medium">Learned</span>
          </div>
          ` : ''}
          ${currentSectionId === null || currentSectionId === undefined || currentSectionId === "" ? `
          <div class="mt-2 pt-1.5 border-t border-[#1a1a1a]">
            <span class="text-gray-600 text-[10px]">${word.section__name || "All Words"}</span>
          </div>
          ` : ''}
        `;

        wordCard.addEventListener("click", (e) => {
            if (!e.target.closest(".delete-word-btn")) {
                showWordDetails(word);
            }
        });

        const deleteBtn = wordCard.querySelector(".delete-word-btn");
        if (deleteBtn) {
            deleteBtn.addEventListener("click", async (e) => {
                e.stopPropagation();
                if (confirm(`Are you sure you want to delete "${word.word}"?`)) {
                    await deleteWord(word.id);
                }
            });
        }

        wordListContainer.appendChild(wordCard);
        });
    }

function showWordDetails(word) {
    // Show word in title
    modalWord.textContent = word.word;
    
    // Show translation if available
    if (word.translation) {
        // Show translation in the title line (compact)
        modalTranslation.textContent = `(${word.translation})`;
        modalTranslation.classList.remove('hidden');
        
        // Show translation in detail section
        modalTranslationDetail.textContent = word.translation;
    } else {
        // Hide translation fields if no translation
        modalTranslation.textContent = '';
        modalTranslation.classList.add('hidden');
        modalTranslationDetail.textContent = 'No translation provided';
    }
    
    modalMeaning.textContent = word.meaning;
    modalWhenToUse.textContent = word.when_to_use || "No usage context provided.";
    
    // Only show section badge when viewing "All Words" section
    if (currentSectionId === null || currentSectionId === undefined || currentSectionId === "") {
        modalSection.classList.remove("hidden");
        modalSection.querySelector("span").textContent =
            word.section__name || "All Words";
    } else {
        modalSection.classList.add("hidden");
    }
    
    // Handle examples
    const examplesContainer = document.getElementById('modal-examples');
    examplesContainer.innerHTML = '';
    
    // Check if we have examples array or single example
    if (word.examples && Array.isArray(word.examples) && word.examples.length > 0) {
        word.examples.forEach(example => {
            const exampleElement = document.createElement('p');
            exampleElement.className = 'text-gray-400 text-xs italic';
            exampleElement.textContent = `• ${example}`;
            examplesContainer.appendChild(exampleElement);
        });
    } else if (word.example) {
        const exampleElement = document.createElement('p');
        exampleElement.className = 'text-gray-400 text-xs italic';
        exampleElement.textContent = word.example;
        examplesContainer.appendChild(exampleElement);
    } else {
        const noExampleElement = document.createElement('p');
        noExampleElement.className = 'text-gray-600 text-xs';
        noExampleElement.textContent = 'No example';
        examplesContainer.appendChild(noExampleElement);
    }
    
    meaningModal.classList.remove("hidden");
}
    async function deleteWord(wordId) {
        try {
            const response = await fetch(`/delete-word/${wordId}/`, {
                method: "DELETE",
                headers: {
                    "X-CSRFToken": getCsrfToken(),
                },
            });

            const result = await response.json();

            if (response.ok) {
                showMessage(result.message, "success");
                // Clear cache for current section
                clearWordsCache();
                fetchWords(currentSectionId);
            } else {
                showMessage(result.error, "error");
            }
        } catch (error) {
            showMessage("An error occurred while deleting the word.", "error");
        }
    }
    
    function clearWordsCache() {
        // Clear all cached words data
        Object.keys(wordsCache).forEach(key => {
            if (key.startsWith(`${currentSectionId || 'all'}_`)) {
                delete wordsCache[key];
            }
        });
    }

    // Form submissions
    createSectionForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const formData = new FormData(createSectionForm);
        const name = formData.get("name").trim();
        const description = formData.get("description")?.trim() || "";
        const isDaily = formData.get("is_daily") === "on";

        if (!name) {
            showMessage("Please enter a section name.", "error");
            return;
        }

        try {
            const response = await fetch("/create-section/", {
                method: "POST",
                headers: {
                    "X-CSRFToken": getCsrfToken(),
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name: name,
                    description: description,
                    is_daily: isDaily,
                }),
            });

            const result = await response.json();

            if (response.ok) {
                showMessage(result.message, "success");
                createSectionForm.reset();
                createSectionModal.classList.add("hidden");
                fetchSections();
            } else {
                showMessage(result.error, "error");
            }
        } catch (error) {
            showMessage(
                "An error occurred while creating the section.",
                "error"
            );
        }
    });

    addWordForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const wordInput = document.getElementById("word-input");
        const translationInput = document.getElementById("translation-input");
        const meaningInput = document.getElementById("meaning-input");
        const exampleInput = document.getElementById("example-input");
        const whenToUseInput = document.getElementById("when-to-use-input");
        const sectionSelect = document.getElementById("section-select");
        
        const word = wordInput.value.trim();
        const translation = translationInput.value?.trim() || "";
        const meaning = meaningInput.value.trim();
        const example = exampleInput.value?.trim() || "";
        const whenToUse = whenToUseInput.value?.trim() || "";
        const sectionId = sectionSelect.value || currentSectionId || null;

        if (!word || !meaning) {
            showMessage(
                "Please fill in both word and meaning fields.",
                "error"
            );
            return;
        }

        loadingIndicator.classList.remove("hidden");
        addWordForm.querySelector('button[type="submit"]').disabled = true;

        try {
            const response = await fetch("/add-word/", {
                method: "POST",
                headers: {
                    "X-CSRFToken": getCsrfToken(),
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    word: word,
                    translation: translation,
                    meaning: meaning,
                    example: example,
                    when_to_use: whenToUse,
                    section_id: sectionId,
                }),
            });

            const result = await response.json();

            if (response.ok) {
                showMessage(result.message, "success");
                addWordForm.reset();
                addWordModal.classList.add("hidden");
                clearWordsCache();
                fetchWords(currentSectionId);
            } else {
                showMessage(result.error, "error");
            }
        } catch (error) {
            showMessage("An error occurred while adding the word.", "error");
        } finally {
            loadingIndicator.classList.add("hidden");
            addWordForm.querySelector('button[type="submit"]').disabled = false;
        }
    });

    editSectionForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = editSectionName.value.trim();
        const description = editSectionDescription.value.trim();
        const isDaily = editDailyCheckbox ? editDailyCheckbox.checked : false;

        if (!name) {
            showMessage("Please enter a section name.", "error");
            return;
        }

        try {
            const response = await fetch(
                `/update-section/${editingSectionId}/`,
                {
                    method: "PUT",
                    headers: {
                        "X-CSRFToken": getCsrfToken(),
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: name,
                        description: description,
                        is_daily: isDaily,
                    }),
                }
            );

            const result = await response.json();

            if (response.ok) {
                showMessage(result.message, "success");
                editSectionModal.classList.add("hidden");
                fetchSections();
                if (currentSectionId == editingSectionId) {
                    currentSectionTitle.textContent = name;
                    currentSectionName = name;
                }
            } else {
                showMessage(result.error, "error");
            }
        } catch (error) {
            showMessage(
                "An error occurred while updating the section.",
                "error"
            );
        }
    });

    // Search functionality
    searchInput.addEventListener("input", (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();
        const wordCards = wordListContainer.querySelectorAll(".word-card");

        wordCards.forEach((card) => {
            const word = card.querySelector("h3").textContent.toLowerCase();
            const meaning = card.querySelector("p").textContent.toLowerCase();
            const isVisible =
                word.includes(searchTerm) || meaning.includes(searchTerm);

            card.style.display = isVisible ? "block" : "none";
        });
    });

    // Initialize the app
    showSectionsView();
});