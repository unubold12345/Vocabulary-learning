# django_test_server/home/urls.py
from django.urls import path
from django.contrib.auth import views as auth_views
from .views import vocabulary, auth

app_name = 'home'

urlpatterns = [  # Changed from index to vocabulary_view
    # Service Worker
    path('service-worker.js', vocabulary.service_worker_view, name='service_worker'),
    # Index
    path('', vocabulary.index_view, name='index'),
    # Authentication URLs
    path('register/', auth.register, name='register'),
    path('login/', auth.user_login, name='user_login'),
    path('logout/', auth.user_logout, name='user_logout'),
    # Vocabulary URLs
    path('sections/', vocabulary.vocabulary_view, name='vocabulary'),
    path('sections/<int:section_id>/', vocabulary.section_words_view, name='section_words'),
    path('add-word/', vocabulary.add_word, name='add_word'),
    path('get-words/', vocabulary.get_words, name='get_words'),
    path('delete-word/<int:word_id>/', vocabulary.delete_word, name='delete_word'),
    path('get-sections/', vocabulary.get_sections, name='get_sections'),
    path('create-section/', vocabulary.create_section, name='create_section'),
    path('delete-section/<int:section_id>/', vocabulary.delete_section, name='delete_section'),
    path('update-section/<int:section_id>/', vocabulary.update_section, name='update_section'),
    path('vocabulary_quiz/', vocabulary.vocabulary_quiz, name='vocabulary_quiz'),
    path('vocabulary_quiz/<int:section_id>/', vocabulary.section_quiz, name='section_quiz'),
    path('profile/', vocabulary.user_profile, name='user_profile'),
    path('friend/<int:user_id>/', vocabulary.friend_profile, name='friend_profile'),
    path('edit-profile/', vocabulary.edit_profile, name='edit_profile'),
    path('check-word/', vocabulary.check_word, name='check_word'),
    path('vocabulary-converter/', vocabulary.vocabulary_converter_view, name='vocabulary_converter'),
    path('save-quiz-result/', vocabulary.save_quiz_result, name='save_quiz_result'),
    path('get-quiz-results/<int:section_id>/', vocabulary.get_section_quiz_results, name='get_section_quiz_results'),
    # Friends URLs
    path('friends/', vocabulary.friends_page, name='friends'),
    path('get-friends-data/', vocabulary.get_friends_data, name='get_friends_data'),
    path('send-friend-request/', vocabulary.send_friend_request, name='send_friend_request'),
    path('respond-friend-request/', vocabulary.respond_friend_request, name='respond_friend_request'),
    path('remove-friend/', vocabulary.remove_friend, name='remove_friend'),
    # Shared Sections URLs
    path('get-shared-sections/', vocabulary.get_shared_sections, name='get_shared_sections'),
    path('get-friends-for-sharing/', vocabulary.get_friends_for_sharing, name='get_friends_for_sharing'),
    path('share-section/', vocabulary.share_section, name='share_section'),
    path('unshare-section/', vocabulary.unshare_section, name='unshare_section'),
    path('unshare-section-all/', vocabulary.unshare_section_all, name='unshare_section_all'),
    path('remove-shared-section/', vocabulary.remove_shared_section, name='remove_shared_section'),
]