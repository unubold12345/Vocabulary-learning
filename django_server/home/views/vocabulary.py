# home/views/vocabulary.py
import json
import os
from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.http import JsonResponse
from django.db.models import Count, Q
from django.db import models
from django.conf import settings
from django.contrib.auth.models import User
from ..models import Vocabulary, VocabularySection, QuizResult, Profile, FriendRequest, Friendship, SharedSection

def ensure_default_section(user):
    """Ensure user has exactly one default section for all vocabulary words"""
    # First, check if we have any default sections
    default_sections = VocabularySection.objects.filter(user=user, is_default=True)
    
    if default_sections.count() == 0:
        # No default section exists, create one
        default_section = VocabularySection.objects.create(
            name="General Vocabulary",  # Your preferred default name
            user=user,
            description='Default section containing all vocabulary words',
            is_default=True
        )
    elif default_sections.count() == 1:
        # Exactly one default section exists, use it
        default_section = default_sections.first()
    else:
        # Multiple default sections exist, consolidate them
        # Keep the first one, merge others into it
        default_section = default_sections.first()
        
        # Move all words from other default sections to the main one
        for section in default_sections[1:]:
            Vocabulary.objects.filter(section=section).update(section=default_section)
            section.delete()
    
    return default_section

def service_worker_view(request):
    """Serve the service worker file from root"""
    from django.http import HttpResponse
    from django.conf import settings
    import os
    
    sw_path = os.path.join(settings.BASE_DIR, 'home', 'static', 'service-worker.js')
    try:
        with open(sw_path, 'r') as f:
            content = f.read()
        response = HttpResponse(content, content_type='application/javascript')
        response['Service-Worker-Allowed'] = '/'
        return response
    except FileNotFoundError:
        return HttpResponse(status=404)

@login_required
def index_view(request):
    user = request.user
    
    # Get statistics
    total_words = Vocabulary.objects.filter(user=user).count()
    total_sections = VocabularySection.objects.filter(user=user).exclude(is_default=True).count()
    total_quizzes = QuizResult.objects.filter(section__user=user).count()
    
    # Calculate learned words (correct in BOTH quiz types)
    green_word_ids = set()
    yellow_word_ids = set()
    
    owned_sections = VocabularySection.objects.filter(user=user)
    shared_sections = SharedSection.objects.filter(shared_with=user).select_related('section')
    all_sections = list(owned_sections) + [s.section for s in shared_sections]
    
    for section in all_sections:
        latest_word_to_trans = QuizResult.objects.filter(
            section=section, user=user, quiz_type='word-to-translation'
        ).order_by('-created_at').first()
        
        if latest_word_to_trans and latest_word_to_trans.answers:
            for answer in latest_word_to_trans.answers:
                if answer.get('is_correct') and answer.get('word_id'):
                    green_word_ids.add(answer.get('word_id'))
        
        latest_trans_to_word = QuizResult.objects.filter(
            section=section, user=user, quiz_type='translation-to-word'
        ).order_by('-created_at').first()
        
        if latest_trans_to_word and latest_trans_to_word.answers:
            for answer in latest_trans_to_word.answers:
                if answer.get('is_correct') and answer.get('word_id'):
                    yellow_word_ids.add(answer.get('word_id'))
    
    learned_words = len(green_word_ids & yellow_word_ids)
    
    # Recent activity
    recent_words = Vocabulary.objects.filter(user=user).order_by('-created_at')[:5]
    recent_quizzes = QuizResult.objects.filter(section__user=user).order_by('-created_at')[:5]
    
    # Word of the day (random word from user's vocabulary)
    word_of_day = None
    if total_words > 0:
        word_of_day = Vocabulary.objects.filter(user=user).order_by('?').first()
    
    context = {
        'total_words': total_words,
        'total_sections': total_sections,
        'total_quizzes': total_quizzes,
        'learned_words': learned_words,
        'recent_words': recent_words,
        'recent_quizzes': recent_quizzes,
        'word_of_day': word_of_day,
    }
    
    response = render(request, 'home/index.html', context)
    response['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    response['Pragma'] = 'no-cache'
    response['Expires'] = '0'
    return response

@login_required
def vocabulary_view(request):
    return render(request, 'home/vocabulary.html')

@login_required
def section_words_view(request, section_id):
    return render(request, 'home/vocabulary.html', {'initial_section_id': section_id})

@login_required
def vocabulary_quiz(request):
    return render(request, 'home/vocabulary_quiz.html')

@login_required
def user_profile(request):
    user = request.user
    total_words = Vocabulary.objects.filter(user=user).count()
    total_sections = VocabularySection.objects.filter(user=user).exclude(is_default=True).count()
    total_quizzes = QuizResult.objects.filter(section__user=user).count()
    
    # Calculate learned words (correct in BOTH quiz types across all sections)
    green_word_ids = set()  # correct in word-to-translation
    yellow_word_ids = set()  # correct in translation-to-word
    
    # Get all sections user has access to (owned + shared)
    owned_sections = VocabularySection.objects.filter(user=user)
    shared_sections = SharedSection.objects.filter(shared_with=user).select_related('section')
    all_sections = list(owned_sections) + [s.section for s in shared_sections]
    
    # For each section, get the latest quiz of each type
    for section in all_sections:
        latest_word_to_trans = QuizResult.objects.filter(
            section=section, user=user, quiz_type='word-to-translation'
        ).order_by('-created_at').first()
        
        if latest_word_to_trans and latest_word_to_trans.answers:
            for answer in latest_word_to_trans.answers:
                if answer.get('is_correct') and answer.get('word_id'):
                    green_word_ids.add(answer.get('word_id'))
        
        latest_trans_to_word = QuizResult.objects.filter(
            section=section, user=user, quiz_type='translation-to-word'
        ).order_by('-created_at').first()
        
        if latest_trans_to_word and latest_trans_to_word.answers:
            for answer in latest_trans_to_word.answers:
                if answer.get('is_correct') and answer.get('word_id'):
                    yellow_word_ids.add(answer.get('word_id'))
    
    learned_words = len(green_word_ids & yellow_word_ids)
    
    profile, created = Profile.objects.get_or_create(user=user)
    
    return render(request, 'home/user_profile.html', {
        'profile_user': user,
        'profile': profile,
        'total_words': total_words,
        'total_sections': total_sections,
        'total_quizzes': total_quizzes,
        'learned_words': learned_words,
        'date_joined': user.date_joined.strftime('%B %d, %Y')
    })

@login_required
def friend_profile(request, user_id):
    try:
        friend = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return redirect('home:vocabulary')
    
    is_friend = Friendship.objects.filter(Q(user1=request.user, user2=friend) | Q(user1=friend, user2=request.user)).exists()
    
    if not is_friend:
        return redirect('home:vocabulary')
    
    total_words = Vocabulary.objects.filter(user=friend).count()
    total_sections = VocabularySection.objects.filter(user=friend).exclude(is_default=True).count()
    total_quizzes = QuizResult.objects.filter(section__user=friend).count()
    
    # Calculate learned words (correct in BOTH quiz types)
    green_word_ids = set()
    yellow_word_ids = set()
    
    latest_word_to_trans = QuizResult.objects.filter(
        user=friend, quiz_type='word-to-translation'
    ).order_by('-created_at').first()
    
    if latest_word_to_trans and latest_word_to_trans.answers:
        for answer in latest_word_to_trans.answers:
            if answer.get('is_correct') and answer.get('word_id'):
                green_word_ids.add(answer.get('word_id'))
    
    latest_trans_to_word = QuizResult.objects.filter(
        user=friend, quiz_type='translation-to-word'
    ).order_by('-created_at').first()
    
    if latest_trans_to_word and latest_trans_to_word.answers:
        for answer in latest_trans_to_word.answers:
            if answer.get('is_correct') and answer.get('word_id'):
                yellow_word_ids.add(answer.get('word_id'))
    
    learned_words = len(green_word_ids & yellow_word_ids)
    
    profile, created = Profile.objects.get_or_create(user=friend)
    
    return render(request, 'home/friend_profile.html', {
        'profile_user': friend,
        'profile': profile,
        'total_words': total_words,
        'total_sections': total_sections,
        'total_quizzes': total_quizzes,
        'learned_words': learned_words,
        'date_joined': friend.date_joined.strftime('%B %d, %Y')
    })

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def edit_profile(request):
    try:
        profile, created = Profile.objects.get_or_create(user=request.user)
        
        if 'picture' in request.FILES:
            picture = request.FILES['picture']
            
            if profile.picture and profile.picture.name != 'default.png':
                old_picture_path = os.path.join(settings.MEDIA_ROOT, profile.picture.name)
                if os.path.exists(old_picture_path):
                    os.remove(old_picture_path)
            
            profile.picture.save(picture.name, picture, save=True)
        
        return JsonResponse({'success': True, 'message': 'Profile updated successfully!'})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)

@login_required
def section_quiz(request, section_id):
    section = VocabularySection.objects.filter(id=section_id).first()
    
    if not section:
        return redirect('home:vocabulary')
    
    is_owner = section.user == request.user
    is_shared = SharedSection.objects.filter(section=section, shared_with=request.user).first()
    
    if not is_owner and not is_shared:
        return redirect('home:vocabulary')
    
    owner = section.user
    
    def serialize_result(result):
        return {
            'id': result.id,
            'quiz_type': result.quiz_type,
            'total_questions': result.total_questions,
            'correct_answers': result.correct_answers,
            'incorrect_count': result.total_questions - result.correct_answers,
            'percentage': result.percentage,
            'answers_json': json.dumps(result.answers) if result.answers else '[]',
            'created_at': result.created_at.strftime('%b %d, %Y %H:%M')
        }
    
    # User's quiz results
    user_translation_to_word = QuizResult.objects.filter(section=section, user=request.user, quiz_type='translation-to-word')[:5]
    user_word_to_translation = QuizResult.objects.filter(section=section, user=request.user, quiz_type='word-to-translation')[:5]
    
    user_translation_data = [serialize_result(r) for r in user_translation_to_word]
    user_word_translation_data = [serialize_result(r) for r in user_word_to_translation]
    
    # Get friends quiz data
    friends_quiz_data = []
    
    if is_owner:
        # Owner can see all friends' quiz history
        shared_with = SharedSection.objects.filter(section=section).select_related('shared_with')
        for shared in shared_with:
            friend = shared.shared_with
            friend_translation = QuizResult.objects.filter(section=section, user=friend, quiz_type='translation-to-word')[:5]
            friend_word_trans = QuizResult.objects.filter(section=section, user=friend, quiz_type='word-to-translation')[:5]
            friends_quiz_data.append({
                'username': friend.username,
                'translation_to_word': [serialize_result(r) for r in friend_translation],
                'word_to_translation': [serialize_result(r) for r in friend_word_trans]
            })
    else:
        # Shared section - show owner and other friends who have this section shared
        # Add owner first
        owner_translation = QuizResult.objects.filter(section=section, user=owner, quiz_type='translation-to-word')[:5]
        owner_word_trans = QuizResult.objects.filter(section=section, user=owner, quiz_type='word-to-translation')[:5]
        friends_quiz_data.append({
            'username': owner.username,
            'translation_to_word': [serialize_result(r) for r in owner_translation],
            'word_to_translation': [serialize_result(r) for r in owner_word_trans]
        })
        
        # Get other friends who have this section shared (excluding owner and current user)
        shared_with_others = SharedSection.objects.filter(section=section).exclude(shared_with=request.user).exclude(shared_with=owner).select_related('shared_with')
        for shared in shared_with_others:
            friend = shared.shared_with
            friend_translation = QuizResult.objects.filter(section=section, user=friend, quiz_type='translation-to-word')[:5]
            friend_word_trans = QuizResult.objects.filter(section=section, user=friend, quiz_type='word-to-translation')[:5]
            friends_quiz_data.append({
                'username': friend.username,
                'translation_to_word': [serialize_result(r) for r in friend_translation],
                'word_to_translation': [serialize_result(r) for r in friend_word_trans]
            })
    
    return render(request, 'home/section_quiz.html', {
        'section_id': section_id,
        'section_name': section.name,
        'is_owner': is_owner,
        'user_translation_to_word_results': user_translation_data,
        'user_word_to_translation_results': user_word_translation_data,
        'friends_quiz_data': friends_quiz_data
    })

@login_required
@require_http_methods(["GET"])
def get_sections(request):
    """Get all sections for the current user"""
    ensure_default_section(request.user)
    
    sections = VocabularySection.objects.filter(user=request.user).annotate(
        word_count=Count('vocabulary')
    ).order_by('-is_default', '-is_daily', 'name')
    
    sections_data = []
    for section in sections:
        shared_with = SharedSection.objects.filter(section=section).select_related('shared_with')
        shared_friends = [{'id': s.shared_with.id, 'username': s.shared_with.username} for s in shared_with]
        
        # Calculate learned words (correct in BOTH quiz types)
        section_word_ids = set(Vocabulary.objects.filter(section=section).values_list('id', flat=True))
        
        green_word_ids = set()  # correct in word-to-translation
        yellow_word_ids = set()  # correct in translation-to-word
        
        latest_word_to_trans = QuizResult.objects.filter(
            section=section, user=request.user, quiz_type='word-to-translation'
        ).order_by('-created_at').first()
        
        if latest_word_to_trans and latest_word_to_trans.answers:
            for answer in latest_word_to_trans.answers:
                if answer.get('is_correct') and answer.get('word_id') in section_word_ids:
                    green_word_ids.add(answer.get('word_id'))
        
        latest_trans_to_word = QuizResult.objects.filter(
            section=section, user=request.user, quiz_type='translation-to-word'
        ).order_by('-created_at').first()
        
        if latest_trans_to_word and latest_trans_to_word.answers:
            for answer in latest_trans_to_word.answers:
                if answer.get('is_correct') and answer.get('word_id') in section_word_ids:
                    yellow_word_ids.add(answer.get('word_id'))
        
        learned_count = len(green_word_ids & yellow_word_ids)
        
        sections_data.append({
            'id': section.id,
            'name': section.name,
            'description': section.description,
            'word_count': section.word_count,
            'learned_count': learned_count,
            'is_default': section.is_default,
            'is_daily': section.is_daily,
            'is_shared': len(shared_friends) > 0,
            'shared_friends': shared_friends
        })
    
    return JsonResponse({'sections': sections_data})

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def create_section(request):
    """Create a new vocabulary section"""
    try:
        data = json.loads(request.body)
        name = data.get('name', '').strip()
        description = data.get('description', '').strip()
        is_daily = data.get('is_daily', False)  # Get daily flag
        
        if not name:
            return JsonResponse({'error': 'Section name is required.'}, status=400)
        
        if name.lower() == 'all words':
            return JsonResponse({'error': 'Cannot create section with reserved name "All Words".'}, status=400)
        
        # Check if section already exists
        if VocabularySection.objects.filter(name__iexact=name, user=request.user).exists():
            return JsonResponse({'error': f'Section "{name}" already exists.'}, status=409)
        
        section = VocabularySection.objects.create(
            name=name,
            description=description,
            user=request.user,
            is_daily=is_daily  # Set daily flag
        )
        
        return JsonResponse({
            'message': 'Section created successfully!',
            'section': {
                'id': section.id,
                'name': section.name,
                'description': section.description,
                'word_count': 0,
                'is_default': section.is_default,
                'is_daily': section.is_daily  # Include in response
            }
        }, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@login_required
@require_http_methods(["PUT"])
@csrf_exempt
def update_section(request, section_id):
    """Update a vocabulary section name, description, and daily flag"""
    try:
        data = json.loads(request.body)
        name = data.get('name', '').strip()
        description = data.get('description', '').strip()
        is_daily = data.get('is_daily', False)  # Get daily flag
        
        if not name:
            return JsonResponse({'error': 'Section name is required.'}, status=400)
        
        section = get_object_or_404(VocabularySection, id=section_id, user=request.user)
        
        # Check if new name conflicts with existing sections (except current one)
        if VocabularySection.objects.filter(name__iexact=name, user=request.user).exclude(id=section_id).exists():
            return JsonResponse({'error': f'Section "{name}" already exists.'}, status=409)
        
        # Update section
        section.name = name
        section.description = description
        section.is_daily = is_daily  # Update daily flag
        section.save()
        
        return JsonResponse({
            'message': 'Section updated successfully!',
            'section': {
                'id': section.id,
                'name': section.name,
                'description': section.description,
                'is_default': section.is_default,
                'is_daily': section.is_daily  # Include in response
            }
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@login_required
@require_http_methods(["DELETE"])
@csrf_exempt
def delete_section(request, section_id):
    """Delete a vocabulary section (except default section)"""
    try:
        section = get_object_or_404(VocabularySection, id=section_id, user=request.user)
        
        if section.is_default:
            return JsonResponse({'error': 'Cannot delete the default section.'}, status=400)
        
        # Get default section to move words to
        default_section = ensure_default_section(request.user)
        
        # Move all words from this section to default section
        Vocabulary.objects.filter(section=section).update(section=default_section)
        
        section_name = section.name
        section.delete()
        
        return JsonResponse({'message': f'Section "{section_name}" deleted successfully. Words moved to default section.'})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def add_word(request):
    try:
        data = json.loads(request.body)
        word = data.get('word', '').strip()
        translation = data.get('translation', '').strip()
        meaning = data.get('meaning', '').strip()
        example = data.get('example', '').strip()
        when_to_use = data.get('when_to_use', '').strip()
        section_id = data.get('section_id')
        
        # Handle multiple examples (for converter)
        examples = data.get('examples', [])
        
        # Debug log
        print(f"Received data - word: {word}, meaning: {meaning}, when_to_use: {when_to_use}, examples: {examples}")
        
        if not word or not meaning:
            return JsonResponse({'error': 'Word and meaning are required.'}, status=400)
        
        # Get section or use default
        if section_id:
            try:
                section = VocabularySection.objects.get(id=section_id, user=request.user)
            except VocabularySection.DoesNotExist:
                return JsonResponse({'error': 'Invalid section selected.'}, status=400)
        else:
            section = ensure_default_section(request.user)
        
        # If we have multiple examples, combine them into one string
        if isinstance(examples, list) and len(examples) > 0:
            if len(examples) == 1:
                example = examples[0]
            else:
                example = "\n".join([f"• {ex}" for ex in examples])
        # If example is empty but we have a single example field, use it
        elif not example and data.get('example'):
            example = data.get('example')
        
        # Create vocabulary entry
        vocab = Vocabulary.objects.create(
            word=word,
            translation=translation,
            meaning=meaning,
            example=example,
            when_to_use=when_to_use,
            user=request.user,
            section=section
        )
        
        print(f"Created vocabulary entry with when_to_use: {vocab.when_to_use}, example: {vocab.example}")
        
        return JsonResponse({
            'message': f'Word saved successfully to "{section.name}"!',
            'word': {
                'id': vocab.id,
                'word': vocab.word,
                'meaning': vocab.meaning,
                'example': vocab.example,
                'when_to_use': vocab.when_to_use,
                'section_id': vocab.section.id,
                'section_name': vocab.section.name
            }
        }, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    except Exception as e:
        print(f"Error in add_word: {str(e)}")
        return JsonResponse({'error': str(e)}, status=500)

@login_required
@require_http_methods(["GET"])
def get_words(request):
    """Get words for a specific section or all words"""
    section_id = request.GET.get('section_id')
    owner_username = request.GET.get('owner')
    
    word_badges = {}  # word_id -> {'green': bool, 'yellow': bool, 'learned': bool}
    learned_owner = None
    
    if section_id:
        try:
            section = VocabularySection.objects.get(id=section_id)
            
            is_owner = section.user == request.user
            is_shared = SharedSection.objects.filter(section=section, shared_with=request.user).exists()
            
            if not is_owner and not is_shared:
                return JsonResponse({'error': 'Section not found.'}, status=404)
            
            # Determine which user's quiz results to use
            if owner_username:
                # Viewing shared section - use owner's quiz results
                try:
                    quiz_user = User.objects.get(username=owner_username)
                    learned_owner = owner_username
                except User.DoesNotExist:
                    quiz_user = request.user
                    learned_owner = None
            else:
                # Viewing own section - use own quiz results
                quiz_user = request.user
            
            # Get the latest quiz of each type
            latest_word_to_trans = QuizResult.objects.filter(
                section=section, user=quiz_user, quiz_type='word-to-translation'
            ).order_by('-created_at').first()
            
            latest_trans_to_word = QuizResult.objects.filter(
                section=section, user=quiz_user, quiz_type='translation-to-word'
            ).order_by('-created_at').first()
            
            # Check which words were answered correctly in each quiz
            green_word_ids = set()  # word-to-translation correct
            yellow_word_ids = set()  # translation-to-word correct
            
            if latest_word_to_trans and latest_word_to_trans.answers:
                for answer in latest_word_to_trans.answers:
                    if answer.get('is_correct') and answer.get('word_id'):
                        green_word_ids.add(answer.get('word_id'))
            
            if latest_trans_to_word and latest_trans_to_word.answers:
                for answer in latest_trans_to_word.answers:
                    if answer.get('is_correct') and answer.get('word_id'):
                        yellow_word_ids.add(answer.get('word_id'))
            
            # Words with green badge (correct in word->translation)
            for wid in green_word_ids:
                if wid not in word_badges:
                    word_badges[wid] = {'green': False, 'yellow': False, 'learned': False}
                word_badges[wid]['green'] = True
            
            # Words with yellow badge (correct in translation->word)
            for wid in yellow_word_ids:
                if wid not in word_badges:
                    word_badges[wid] = {'green': False, 'yellow': False, 'learned': False}
                word_badges[wid]['yellow'] = True
            
            # Words that are learned (correct in BOTH)
            learned_ids = green_word_ids & yellow_word_ids
            for wid in learned_ids:
                word_badges[wid]['learned'] = True
            
            words = Vocabulary.objects.filter(section=section).select_related('section').values(
                'id', 'word', 'translation', 'meaning', 'example', 'when_to_use', 'section__name'
            ).order_by('-created_at')
        except VocabularySection.DoesNotExist:
            return JsonResponse({'error': 'Section not found.'}, status=404)
        except User.DoesNotExist:
            quiz_user = request.user
            learned_owner = None
    else:
        # Get all words across all sections (when viewing "All Words")
        words = Vocabulary.objects.filter(user=request.user).select_related('section').values(
            'id', 'word', 'translation', 'meaning', 'example', 'when_to_use', 'section__name'
        ).order_by('-created_at')
        
        # Get all sections for this user
        user_sections = VocabularySection.objects.filter(user=request.user)
        
        # Calculate learned badges across all sections
        for section in user_sections:
            latest_word_to_trans = QuizResult.objects.filter(
                section=section, user=request.user, quiz_type='word-to-translation'
            ).order_by('-created_at').first()
            
            latest_trans_to_word = QuizResult.objects.filter(
                section=section, user=request.user, quiz_type='translation-to-word'
            ).order_by('-created_at').first()
            
            green_ids = set()
            yellow_ids = set()
            
            if latest_word_to_trans and latest_word_to_trans.answers:
                for answer in latest_word_to_trans.answers:
                    if answer.get('is_correct') and answer.get('word_id'):
                        green_ids.add(answer.get('word_id'))
            
            if latest_trans_to_word and latest_trans_to_word.answers:
                for answer in latest_trans_to_word.answers:
                    if answer.get('is_correct') and answer.get('word_id'):
                        yellow_ids.add(answer.get('word_id'))
            
            # Update badges
            for wid in green_ids:
                if wid not in word_badges:
                    word_badges[wid] = {'green': False, 'yellow': False, 'learned': False}
                word_badges[wid]['green'] = True
            
            for wid in yellow_ids:
                if wid not in word_badges:
                    word_badges[wid] = {'green': False, 'yellow': False, 'learned': False}
                word_badges[wid]['yellow'] = True
            
            learned_ids = green_ids & yellow_ids
            for wid in learned_ids:
                word_badges[wid]['learned'] = True
    
    # Process examples to handle multiple examples
    word_list = []
    for word in words:
        word_dict = dict(word)
        badges = word_badges.get(word_dict['id'], {'green': False, 'yellow': False, 'learned': False})
        word_dict['has_green_badge'] = badges['green']
        word_dict['has_yellow_badge'] = badges['yellow']
        word_dict['is_learned'] = badges['learned']
        word_dict['learned_owner'] = learned_owner if badges['learned'] else None
        # Convert single example string to list of examples
        if word_dict['example']:
            # Split by bullet points or newlines
            examples = []
            if '•' in word_dict['example']:
                # Handle bullet points
                lines = word_dict['example'].split('\n')
                for line in lines:
                    line = line.strip()
                    if line.startswith('•'):
                        examples.append(line[1:].strip())
                    elif line:
                        examples.append(line)
            else:
                # Handle simple newline separated examples
                examples = [ex.strip() for ex in word_dict['example'].split('\n') if ex.strip()]
            word_dict['examples'] = examples
        else:
            word_dict['examples'] = []
        word_list.append(word_dict)
    
    return JsonResponse({'words': word_list})

@login_required
@require_http_methods(["DELETE"])
@csrf_exempt
def delete_word(request, word_id):
    try:
        word_to_delete = get_object_or_404(Vocabulary, id=word_id, user=request.user)
        word_to_delete.delete()
        
        return JsonResponse({'message': 'Word deleted successfully!'}, status=200)

    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
    
# Add this new view to your views.py
@login_required
@require_http_methods(["POST"])
@csrf_exempt
def check_word(request):
    """Check if a word already exists and return duplicate info"""
    try:
        data = json.loads(request.body)
        word = data.get('word', '').strip()
        section_id = data.get('section_id')
        force_add = data.get('force_add', False)
        
        if not word:
            return JsonResponse({'error': 'Word is required.'}, status=400)
        
        # Get the target section name for the message
        if section_id:
            try:
                target_section = VocabularySection.objects.get(id=section_id, user=request.user)
                target_section_name = target_section.name
            except VocabularySection.DoesNotExist:
                return JsonResponse({'error': 'Invalid section selected.'}, status=400)
        else:
            target_section = ensure_default_section(request.user)
            target_section_name = target_section.name
        
        # Check for duplicate word across ALL sections for this user
        existing_word = Vocabulary.objects.filter(
            word__iexact=word, 
            user=request.user
        ).select_related('section').first()
        
        if existing_word and not force_add:
            return JsonResponse({
                'exists': True,
                'existing_section': existing_word.section.name,
                'message': f'The word "{word}" already exists in the "{existing_word.section.name}" section.'
            })
        else:
            return JsonResponse({
                'exists': False,
                'message': 'Word can be added.'
            })
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
    

@login_required
def vocabulary_converter_view(request):
    """View for the vocabulary converter page"""
    return render(request, 'home/vocabulary_converter.html')

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def save_quiz_result(request):
    """Save a quiz result"""
    try:
        data = json.loads(request.body)
        section_id = data.get('section_id')
        quiz_type = data.get('quiz_type')
        total_questions = data.get('total_questions')
        correct_answers = data.get('correct_answers')
        answers = data.get('answers', [])
        
        if not all([section_id, quiz_type, total_questions is not None, correct_answers is not None]):
            return JsonResponse({'error': 'Missing required fields.'}, status=400)
        
        section = VocabularySection.objects.filter(id=section_id).first()
        if not section:
            return JsonResponse({'error': 'Section not found.'}, status=404)
        
        is_owner = section.user == request.user
        is_shared = SharedSection.objects.filter(section=section, shared_with=request.user).exists()
        
        if not is_owner and not is_shared:
            return JsonResponse({'error': 'You do not have access to this section.'}, status=403)
        
        percentage = round((correct_answers / total_questions) * 100) if total_questions > 0 else 0
        
        quiz_result = QuizResult.objects.create(
            user=request.user,
            section=section,
            quiz_type=quiz_type,
            total_questions=total_questions,
            correct_answers=correct_answers,
            percentage=percentage,
            answers=answers
        )
        
        return JsonResponse({
            'message': 'Quiz result saved successfully!',
            'result_id': quiz_result.id,
            'percentage': percentage
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data.'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@login_required
@require_http_methods(["GET"])
def get_section_quiz_results(request, section_id):
    """Get quiz results for a specific section"""
    section = get_object_or_404(VocabularySection, id=section_id, user=request.user)
    quiz_results = QuizResult.objects.filter(section=section)[:5]
    
    results_data = []
    for result in quiz_results:
        results_data.append({
            'id': result.id,
            'quiz_type': result.quiz_type,
            'total_questions': result.total_questions,
            'correct_answers': result.correct_answers,
            'percentage': result.percentage,
            'answers': result.answers,
            'created_at': result.created_at.strftime('%b %d, %Y %H:%M')
        })
    
    return JsonResponse({'results': results_data})

@login_required
def friends_page(request):
    user = request.user
    
    friends = []
    friendships = Friendship.objects.filter(Q(user1=user) | Q(user2=user))
    for friendship in friendships:
        friend = friendship.get_friend(user)
        friends.append({
            'id': friend.id,
            'username': friend.username,
            'avatar': friend.username[0].upper(),
            'profile_picture': None
        })
        try:
            if friend.profile.picture and friend.profile.picture.url:
                friends[-1]['profile_picture'] = friend.profile.picture.url
        except:
            pass
    
    pending_requests = []
    requests = FriendRequest.objects.filter(to_user=user).select_related('from_user__profile')
    for req in requests:
        profile_picture = None
        try:
            if req.from_user.profile.picture and req.from_user.profile.picture.url:
                profile_picture = req.from_user.profile.picture.url
        except:
            pass
        pending_requests.append({
            'id': req.id,
            'from_user_id': req.from_user.id,
            'from_username': req.from_user.username,
            'from_avatar': req.from_user.username[0].upper(),
            'profile_picture': profile_picture
        })
    
    sent_requests = []
    sent = FriendRequest.objects.filter(from_user=user).select_related('to_user__profile')
    for req in sent:
        profile_picture = None
        try:
            if req.to_user.profile.picture and req.to_user.profile.picture.url:
                profile_picture = req.to_user.profile.picture.url
        except:
            pass
        sent_requests.append({
            'id': req.id,
            'to_user_id': req.to_user.id,
            'to_username': req.to_user.username,
            'to_avatar': req.to_user.username[0].upper(),
            'profile_picture': profile_picture
        })
    
    return render(request, 'home/friends.html', {
        'friends': friends,
        'pending_requests': pending_requests,
        'sent_requests': sent_requests
    })

@login_required
@require_http_methods(["GET"])
def get_friends_data(request):
    user = request.user
    
    friends = []
    friendships = Friendship.objects.filter(Q(user1=user) | Q(user2=user))
    for friendship in friendships:
        friend = friendship.get_friend(user)
        friends.append({
            'id': friend.id,
            'username': friend.username,
            'avatar': friend.username[0].upper(),
            'profile_picture': None
        })
        try:
            if friend.profile.picture and friend.profile.picture.url:
                friends[-1]['profile_picture'] = friend.profile.picture.url
        except:
            pass
    
    pending_requests = []
    requests = FriendRequest.objects.filter(to_user=user).select_related('from_user__profile')
    for req in requests:
        profile_picture = None
        try:
            if req.from_user.profile.picture and req.from_user.profile.picture.url:
                profile_picture = req.from_user.profile.picture.url
        except:
            pass
        pending_requests.append({
            'id': req.id,
            'from_user_id': req.from_user.id,
            'from_username': req.from_user.username,
            'from_avatar': req.from_user.username[0].upper(),
            'profile_picture': profile_picture
        })
    
    sent_requests = []
    sent = FriendRequest.objects.filter(from_user=user).select_related('to_user__profile')
    for req in sent:
        profile_picture = None
        try:
            if req.to_user.profile.picture and req.to_user.profile.picture.url:
                profile_picture = req.to_user.profile.picture.url
        except:
            pass
        sent_requests.append({
            'id': req.id,
            'to_user_id': req.to_user.id,
            'to_username': req.to_user.username,
            'to_avatar': req.to_user.username[0].upper(),
            'profile_picture': profile_picture
        })
    
    return JsonResponse({
        'friends': friends,
        'pending_requests': pending_requests,
        'sent_requests': sent_requests
    })

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def send_friend_request(request):
    try:
        data = json.loads(request.body)
        username = data.get('username', '').strip()
        
        if not username:
            return JsonResponse({'success': False, 'error': 'Username is required.'}, status=400)
        
        if username == request.user.username:
            return JsonResponse({'success': False, 'error': 'You cannot add yourself as a friend.'}, status=400)
        
        try:
            target_user = User.objects.get(username=username)
        except User.DoesNotExist:
            return JsonResponse({'success': False, 'error': 'User not found.'}, status=404)
        
        if Friendship.objects.filter(Q(user1=request.user, user2=target_user) | Q(user1=target_user, user2=request.user)).exists():
            return JsonResponse({'success': False, 'error': 'You are already friends.'}, status=400)
        
        if FriendRequest.objects.filter(from_user=request.user, to_user=target_user).exists():
            return JsonResponse({'success': False, 'error': 'Request already sent.'}, status=400)
        
        if FriendRequest.objects.filter(from_user=target_user, to_user=request.user).exists():
            return JsonResponse({'success': False, 'error': 'This user has already sent you a request. Accept it instead.'}, status=400)
        
        FriendRequest.objects.create(from_user=request.user, to_user=target_user)
        
        return JsonResponse({'success': True, 'message': f'Friend request sent to {username}!'})
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'error': 'Invalid JSON.'}, status=400)
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def respond_friend_request(request):
    try:
        data = json.loads(request.body)
        request_id = data.get('request_id')
        action = data.get('action')
        
        friend_request = get_object_or_404(FriendRequest, id=request_id, to_user=request.user)
        
        if action == 'accept':
            Friendship.objects.create(user1=request.user, user2=friend_request.from_user)
            friend_request.delete()
            return JsonResponse({'success': True, 'message': 'Friend request accepted!'})
        elif action == 'decline':
            friend_request.delete()
            return JsonResponse({'success': True, 'message': 'Friend request declined.'})
        else:
            return JsonResponse({'success': False, 'error': 'Invalid action.'}, status=400)
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def remove_friend(request):
    try:
        data = json.loads(request.body)
        friend_id = data.get('friend_id')
        
        friendship = Friendship.objects.filter(
            Q(user1=request.user, user2_id=friend_id) | 
            Q(user1_id=friend_id, user2=request.user)
        ).first()
        
        if not friendship:
            return JsonResponse({'success': False, 'error': 'Friendship not found.'}, status=404)
        
        friendship.delete()
        return JsonResponse({'success': True, 'message': 'Friend removed.'})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)

@login_required
@require_http_methods(["GET"])
def get_shared_sections(request):
    shared_sections = SharedSection.objects.filter(shared_with=request.user).select_related('section', 'owner')
    sections_data = []
    for shared in shared_sections:
        word_count = Vocabulary.objects.filter(section=shared.section).count()
        
        # Get other friends who also have this section shared
        other_sharers = SharedSection.objects.filter(section=shared.section).exclude(shared_with=request.user).select_related('shared_with')
        other_friends = [{'id': s.shared_with.id, 'username': s.shared_with.username} for s in other_sharers]
        
        # Calculate owner's learned words (correct in BOTH quiz types)
        section_word_ids = set(Vocabulary.objects.filter(section=shared.section).values_list('id', flat=True))
        
        green_word_ids = set()
        yellow_word_ids = set()
        
        latest_word_to_trans = QuizResult.objects.filter(
            section=shared.section, user=shared.owner, quiz_type='word-to-translation'
        ).order_by('-created_at').first()
        
        if latest_word_to_trans and latest_word_to_trans.answers:
            for answer in latest_word_to_trans.answers:
                if answer.get('is_correct') and answer.get('word_id') in section_word_ids:
                    green_word_ids.add(answer.get('word_id'))
        
        latest_trans_to_word = QuizResult.objects.filter(
            section=shared.section, user=shared.owner, quiz_type='translation-to-word'
        ).order_by('-created_at').first()
        
        if latest_trans_to_word and latest_trans_to_word.answers:
            for answer in latest_trans_to_word.answers:
                if answer.get('is_correct') and answer.get('word_id') in section_word_ids:
                    yellow_word_ids.add(answer.get('word_id'))
        
        learned_count = len(green_word_ids & yellow_word_ids)
        
        sections_data.append({
            'id': shared.section.id,
            'share_id': shared.id,
            'name': shared.section.name,
            'description': shared.section.description,
            'word_count': word_count,
            'learned_count': learned_count,
            'owner': shared.owner.username,
            'owner_avatar': shared.owner.username[0].upper(),
            'other_friends': other_friends
        })
    return JsonResponse({'shared_sections': sections_data})

@login_required
@require_http_methods(["GET"])
def get_friends_for_sharing(request):
    section_id = request.GET.get('section_id')
    friendships = Friendship.objects.filter(Q(user1=request.user) | Q(user2=request.user))
    friends_data = []
    for friendship in friendships:
        friend = friendship.get_friend(request.user)
        if section_id:
            has_shared = SharedSection.objects.filter(section_id=section_id, shared_with=friend).exists()
        else:
            has_shared = SharedSection.objects.filter(section__user=request.user, shared_with=friend).exists()
        friends_data.append({
            'id': friend.id,
            'username': friend.username,
            'avatar': friend.username[0].upper(),
            'has_shared': has_shared
        })
    return JsonResponse({'friends': friends_data})

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def share_section(request):
    try:
        data = json.loads(request.body)
        section_id = data.get('section_id')
        friend_id = data.get('friend_id')
        
        section = get_object_or_404(VocabularySection, id=section_id, user=request.user)
        friend = get_object_or_404(User, id=friend_id)
        
        is_friend = Friendship.objects.filter(Q(user1=request.user, user2=friend) | Q(user1=friend, user2=request.user)).exists()
        if not is_friend:
            return JsonResponse({'success': False, 'error': 'You are not friends with this user.'}, status=400)
        
        if section.user != request.user:
            return JsonResponse({'success': False, 'error': 'You can only share your own sections.'}, status=400)
        
        shared_section, created = SharedSection.objects.get_or_create(
            section=section,
            shared_with=friend,
            defaults={'owner': request.user}
        )
        
        if not created:
            return JsonResponse({'success': False, 'error': 'Section already shared with this user.'}, status=400)
        
        return JsonResponse({'success': True, 'message': f'Section "{section.name}" shared with {friend.username}!'})
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'error': 'Invalid JSON.'}, status=400)
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def unshare_section(request):
    try:
        data = json.loads(request.body)
        section_id = data.get('section_id')
        friend_id = data.get('friend_id')
        
        shared_section = SharedSection.objects.filter(
            section_id=section_id,
            owner=request.user,
            shared_with_id=friend_id
        ).first()
        
        if not shared_section:
            return JsonResponse({'success': False, 'error': 'Shared section not found.'}, status=404)
        
        shared_section.delete()
        return JsonResponse({'success': True, 'message': 'Section unshared.'})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def unshare_section_all(request):
    try:
        data = json.loads(request.body)
        section_id = data.get('section_id')
        
        section = get_object_or_404(VocabularySection, id=section_id, user=request.user)
        
        deleted_count, _ = SharedSection.objects.filter(section=section, owner=request.user).delete()
        
        if deleted_count > 0:
            return JsonResponse({'success': True, 'message': f'Section unshared from {deleted_count} friend(s).'})
        else:
            return JsonResponse({'success': False, 'error': 'Section was not shared with anyone.'}, status=400)
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)

@login_required
@require_http_methods(["POST"])
@csrf_exempt
def remove_shared_section(request):
    try:
        data = json.loads(request.body)
        share_id = data.get('share_id')
        
        shared_section = SharedSection.objects.filter(id=share_id, shared_with=request.user).first()
        
        if not shared_section:
            return JsonResponse({'success': False, 'error': 'Shared section not found.'}, status=404)
        
        shared_section.delete()
        return JsonResponse({'success': True, 'message': 'Shared section removed.'})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)


