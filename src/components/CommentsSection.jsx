import { useEffect, useMemo, useRef, useState } from 'react';
import { createComment, fetchComments } from '../api/blog';
import { sanitizeHtml } from '../utils/markdown';
import { renderEmojiHtml } from '../utils/emoji';
import emojiLists from '../utils/emojiList';
import { avatarDataUrl } from '../utils/avatar';

const COMMENT_PAGE_SIZE = 10;

function getEmojiItems(group) {
  const file = group.file || '.jpg';
  const placeholder = group.placeholder || '';
  if (group.emoji && typeof group.emoji === 'object') {
    return Object.entries(group.emoji).map(([alias, filename]) => ({
      key: `${group.path}-${alias}`,
      code: placeholder.replace('{alias}', alias),
      title: alias,
      src: `/emoji/${group.path}${encodeURIComponent(filename)}${file}`,
    }));
  }
  const excluded = Array.isArray(group.excludeNums) ? group.excludeNums : [];
  const maxNum = Number(group.maxNum) || 0;
  const items = [];
  for (let index = 1; index <= maxNum; index += 1) {
    if (excluded.includes(index)) {
      continue;
    }
    items.push({
      key: `${group.path}-${index}`,
      code: placeholder.replace('{alias}', String(index)),
      title: String(index),
      src: `/emoji/${group.path}${index}${file}`,
    });
  }
  return items;
}

function CommentsSection({ target }) {
  const [comments, setComments] = useState([]);
  const [commentLoading, setCommentLoading] = useState(true);
  const [commentError, setCommentError] = useState('');
  const [commentTotal, setCommentTotal] = useState(0);
  const [commentPage, setCommentPage] = useState(1);
  const [commentLoadingMore, setCommentLoadingMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [parentComment, setParentComment] = useState(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [emojiTab, setEmojiTab] = useState(0);
  const textareaRef = useRef(null);
  const emojiRef = useRef(null);
  const [formData, setFormData] = useState({
    nickname: '',
    email: '',
    website: '',
    content: '',
  });

  const emojiGroups = useMemo(
    () =>
      emojiLists.map((group) => ({
        name: group.name || '表情',
        items: getEmojiItems(group),
      })),
    []
  );

  useEffect(() => {
    let active = true;
    async function loadComments() {
      setCommentLoading(true);
      setCommentError('');
      try {
        const data = await fetchComments(target, 1, COMMENT_PAGE_SIZE);
        if (active) {
          setComments(data.comment_list || []);
          setCommentTotal(Number(data.total || 0));
          setCommentPage(1);
        }
      } catch (exp) {
        if (active) {
          setCommentError(exp.message || '评论加载失败');
        }
      } finally {
        if (active) {
          setCommentLoading(false);
        }
      }
    }
    loadComments();
    return () => {
      active = false;
    };
  }, [target]);

  useEffect(() => {
    if (!emojiOpen) {
      return undefined;
    }
    const onDocumentClick = (event) => {
      if (
        emojiRef.current &&
        !emojiRef.current.contains(event.target) &&
        !event.target.closest?.('.emoji-toggle')
      ) {
        setEmojiOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setEmojiOpen(false);
      }
    };
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [emojiOpen]);

  const onInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const insertEmoji = (code) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setFormData((prev) => ({ ...prev, content: prev.content + code }));
      return;
    }
    const start = textarea.selectionStart ?? formData.content.length;
    const end = textarea.selectionEnd ?? start;
    const nextContent = `${formData.content.slice(0, start)}${code}${formData.content.slice(end)}`;
    setFormData((prev) => ({ ...prev, content: nextContent }));
    window.requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + code.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const startReply = (comment) => {
    setParentComment({ id: comment.comment_id, nickname: comment.nickname });
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const onSubmitComment = async (event) => {
    event.preventDefault();
    if (!formData.nickname || !formData.email || !formData.content) {
      setCommentError('昵称、邮箱、评论内容不能为空');
      return;
    }
    setSubmitting(true);
    setCommentError('');
    try {
      await createComment({
        ...formData,
        target,
        parent_comment_id: parentComment ? parentComment.id : undefined,
      });
      const data = await fetchComments(target, 1, COMMENT_PAGE_SIZE);
      setComments(data.comment_list || []);
      setCommentTotal(Number(data.total || 0));
      setCommentPage(1);
      setParentComment(null);
      setFormData((prev) => ({
        ...prev,
        content: '',
      }));
    } catch (exp) {
      setCommentError(exp.message || '评论提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const loadMoreComments = async () => {
    if (commentLoadingMore || comments.length >= commentTotal) {
      return;
    }
    setCommentLoadingMore(true);
    setCommentError('');
    try {
      const nextPage = commentPage + 1;
      const data = await fetchComments(target, nextPage, COMMENT_PAGE_SIZE);
      const nextComments = data.comment_list || [];
      setComments((prev) => {
        const seen = new Set(prev.map((item) => item.comment_id));
        return [...prev, ...nextComments.filter((item) => !seen.has(item.comment_id))];
      });
      setCommentTotal(Number(data.total || 0));
      setCommentPage(nextPage);
    } catch (exp) {
      setCommentError(exp.message || '评论加载失败');
    } finally {
      setCommentLoadingMore(false);
    }
  };

  const activeGroup = emojiGroups[emojiTab] || emojiGroups[0];

  return (
    <section className="panel comment-panel">
      <h2>评论（{commentTotal}）</h2>
      <form className="comment-form" onSubmit={onSubmitComment}>
        <div className="comment-form__row">
          <input
            name="nickname"
            value={formData.nickname}
            onChange={onInputChange}
            placeholder="昵称 *"
          />
          <input
            name="email"
            value={formData.email}
            onChange={onInputChange}
            placeholder="邮箱 *"
          />
          <input
            name="website"
            value={formData.website}
            onChange={onInputChange}
            placeholder="网站（可选）"
          />
        </div>
        <textarea
          ref={textareaRef}
          name="content"
          value={formData.content}
          onChange={onInputChange}
          placeholder="评论支持 markdown 语法..."
        />

        {parentComment && (
          <div className="reply-banner">
            <span>回复 @{parentComment.nickname}</span>
            <button type="button" onClick={() => setParentComment(null)} aria-label="取消回复">
              取消回复
            </button>
          </div>
        )}

        <div className="comment-form__toolbar">
          <div className="comment-form__tools">
            <button
              type="button"
              className={`emoji-toggle ${emojiOpen ? 'is-open' : ''}`.trim()}
              onClick={() => setEmojiOpen((prev) => !prev)}
              aria-label="插入表情"
              aria-expanded={emojiOpen}
              title="插入表情"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M8.5 14.5a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01" />
              </svg>
            </button>
          </div>
          <button type="submit" className="comment-submit" disabled={submitting}>
            {submitting ? '提交中...' : '提交评论'}
          </button>
        </div>

        {emojiOpen && activeGroup && (
          <div className="emoji-picker" ref={emojiRef}>
            <div className="emoji-picker__tabs">
              {emojiGroups.map((group, index) => (
                <button
                  key={group.name}
                  type="button"
                  className={index === emojiTab ? 'active' : ''}
                  onClick={() => setEmojiTab(index)}
                >
                  {group.name}
                </button>
              ))}
            </div>
            <div className="emoji-picker__grid">
              {activeGroup.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  title={item.title}
                  onClick={() => insertEmoji(item.code)}
                >
                  <img src={item.src} alt={item.title} loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        )}
      </form>

      {commentLoading && <p className="state-tip">正在加载评论...</p>}
      {commentError && <p className="state-tip state-tip--error">{commentError}</p>}

      {!commentLoading && !commentError && (
        <>
          <div className="comment-list">
            {comments.length === 0 && <p className="state-tip">还没有评论，欢迎抢沙发。</p>}
            {comments.map((item) => (
              <article key={item.comment_id} className="comment-item">
                <img
                  className="comment-avatar"
                  src={avatarDataUrl(item.avatar_hash || item.nickname)}
                  alt={item.nickname}
                  loading="lazy"
                  decoding="async"
                />
                <div className="comment-item-main">
                  <div className="comment-item-head">
                    <strong>{item.nickname}</strong>
                    <span>
                      {item.created_time}
                      <button
                        type="button"
                        className="comment-reply-btn"
                        onClick={() => startReply(item)}
                      >
                        回复
                      </button>
                    </span>
                  </div>
                  {(item.country || item.province || item.city) && (
                    <p className="comment-location">
                      {item.country || ''} {item.province || ''} {item.city || ''}
                    </p>
                  )}
                  {item.reply_to && item.parent_comment && (
                    <blockquote className="comment-quote">
                      <span>回复 @{item.reply_to_user}</span>
                      <div
                        dangerouslySetInnerHTML={{
                          __html: renderEmojiHtml(sanitizeHtml(item.parent_comment)),
                        }}
                      />
                    </blockquote>
                  )}
                  <div
                    className="comment-body"
                    dangerouslySetInnerHTML={{ __html: renderEmojiHtml(sanitizeHtml(item.comment)) }}
                  />
                </div>
              </article>
            ))}
          </div>
          {comments.length < commentTotal && (
            <div className="comment-more">
              <button type="button" onClick={loadMoreComments} disabled={commentLoadingMore}>
                {commentLoadingMore
                  ? '加载中...'
                  : `加载更多评论（已显示 ${comments.length}/${commentTotal}）`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default CommentsSection;
