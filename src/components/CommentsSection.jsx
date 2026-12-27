import { useEffect, useMemo, useRef, useState } from 'react';
import { createComment, fetchComments } from '../api/blog';
import { sanitizeHtml } from '../utils/markdown';
import { renderEmojiHtml } from '../utils/emoji';
import emojiLists from '../utils/emojiList';
import { avatarDataUrl } from '../utils/avatar';

const COMMENT_PAGE_SIZE = 10;
const MAX_COMMENT_LENGTH = 150;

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

const MAX_COMMENT_DEPTH = 2;

function limitCommentTree(nodes, depth = 0) {
  const result = [];
  nodes.forEach((node) => {
    const copy = { ...node, children: [] };
    result.push(copy);
    if (depth < MAX_COMMENT_DEPTH) {
      copy.children = limitCommentTree(node.children, depth + 1);
    } else {
      // 超过最大嵌套深度后，把更深回复平铺为同级，避免无限缩进
      result.push(...limitCommentTree(node.children, depth));
    }
  });
  return result;
}

function buildCommentTree(comments) {
  const nodes = new Map();
  comments.forEach((item) => {
    nodes.set(item.comment_id, { ...item, children: [] });
  });
  const anchorToId = new Map();
  comments.forEach((item) => {
    if (item.anchor) {
      anchorToId.set(item.anchor, item.comment_id);
    }
  });

  const parentOf = new Map();
  comments.forEach((item) => {
    let parentId = item.parent_id;
    if (!parentId && item.parent_anchor) {
      parentId = anchorToId.get(item.parent_anchor);
    }
    if (parentId && parentId !== item.comment_id && nodes.has(parentId)) {
      parentOf.set(item.comment_id, parentId);
    }
  });

  // 防御异常数据造成的循环引用：发现环时断开当前节点，让它回到顶层
  for (const id of nodes.keys()) {
    const path = new Set();
    let current = id;
    while (current && parentOf.has(current)) {
      if (path.has(current)) {
        parentOf.delete(current);
        break;
      }
      path.add(current);
      current = parentOf.get(current);
    }
  }

  const roots = [];
  comments.forEach((item) => {
    const node = nodes.get(item.comment_id);
    const parentId = parentOf.get(item.comment_id);
    const parent = parentId ? nodes.get(parentId) : null;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });

  roots.sort((a, b) => b.comment_id - a.comment_id);
  const sortChildren = (list) => {
    list.sort((a, b) => a.comment_id - b.comment_id);
    list.forEach((child) => sortChildren(child.children));
  };
  roots.forEach((root) => sortChildren(root.children));
  return limitCommentTree(roots);
}

function formatCommentLocation(comment) {
  const parts = [comment.country, comment.province, comment.city]
    .map((part) => (part || '').trim())
    .filter(Boolean);
  const deduped = parts.filter((part, index) => part !== parts[index - 1]);
  return deduped.join(' · ');
}

function LocationBadge({ comment }) {
  const location = formatCommentLocation(comment);
  if (!location) {
    return null;
  }
  return (
    <span className="comment-location" title="IP 归属地">
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path
          d="M8 14.2s4.2-3.7 4.2-7.1a4.2 4.2 0 1 0-8.4 0c0 3.4 4.2 7.1 4.2 7.1Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="7" r="1.4" fill="currentColor" />
      </svg>
      {location}
    </span>
  );
}

function CommentNode({ comment, depth, onReply, activeReplyId }) {
  const nested = depth > 0;
  const avatarSeed = comment.avatar_hash || comment.nickname;
  return (
    <div
      className={`comment-thread ${nested ? 'comment-thread--nested' : ''} ${
        activeReplyId === comment.comment_id ? 'is-replying' : ''
      }`.trim()}
      data-comment-id={comment.comment_id}
    >
      <article className="comment-item">
        <img
          className="comment-avatar"
          src={avatarDataUrl(avatarSeed)}
          alt={comment.nickname}
          loading="lazy"
          decoding="async"
        />
        <div className="comment-item-main">
          <div className="comment-item-head">
            <strong>{comment.nickname}</strong>
            {comment.blogger && <span className="comment-blogger">博主</span>}
            <LocationBadge comment={comment} />
            <span className="comment-meta">
              {comment.created_time}
              <button type="button" className="comment-reply-btn" onClick={() => onReply(comment)}>
                回复
              </button>
            </span>
          </div>
          {nested && comment.reply_to_user && (
            <p className="comment-reply-to">回复 @{comment.reply_to_user}</p>
          )}
          {comment.reply_to && comment.parent_comment && !nested && (
            <blockquote className="comment-quote">
              <span>回复 @{comment.reply_to_user}</span>
              <div
                dangerouslySetInnerHTML={{
                  __html: renderEmojiHtml(sanitizeHtml(comment.parent_comment)),
                }}
              />
            </blockquote>
          )}
          <div
            className="comment-body"
            dangerouslySetInnerHTML={{ __html: renderEmojiHtml(sanitizeHtml(comment.comment)) }}
          />
        </div>
      </article>
      {comment.children.length > 0 && (
        <div className="comment-children">
          {comment.children.map((child) => (
            <CommentNode
              key={child.comment_id}
              comment={child}
              depth={depth + 1}
              onReply={onReply}
              activeReplyId={activeReplyId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CommentsSection({ target }) {
  const [comments, setComments] = useState([]);
  const [commentLoading, setCommentLoading] = useState(true);
  const [commentError, setCommentError] = useState('');
  const [commentSubmitError, setCommentSubmitError] = useState('');
  const [commentNotice, setCommentNotice] = useState('');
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
  const [honeypot, setHoneypot] = useState('');
  const [formOpenedAt, setFormOpenedAt] = useState(() => Date.now());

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
    if (submitting) {
      return;
    }
    if (!formData.nickname || !formData.email || !formData.content) {
      setCommentSubmitError('昵称、邮箱、评论内容不能为空');
      return;
    }
    if (formData.content.length > MAX_COMMENT_LENGTH) {
      setCommentSubmitError(`评论内容不能超过 ${MAX_COMMENT_LENGTH} 字`);
      return;
    }
    setSubmitting(true);
    setCommentSubmitError('');
    setCommentNotice('');
    try {
      const result = await createComment({
        ...formData,
        target,
        contact_confirm: honeypot,
        form_opened_at: formOpenedAt,
        parent_comment_id: parentComment ? parentComment.id : undefined,
      });
      const notice = result?.msg_cn;
      setCommentNotice(notice && notice !== '成功.' ? notice : '评论已提交');
      setFormOpenedAt(Date.now());
      setHoneypot('');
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
      setCommentSubmitError(exp.message || '评论提交失败');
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
  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);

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
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              if (event.nativeEvent?.isComposing) {
                return;
              }
              event.preventDefault();
              onSubmitComment(event);
            }
          }}
          maxLength={MAX_COMMENT_LENGTH}
          aria-keyshortcuts="Control+Enter Meta+Enter"
          placeholder="评论支持 markdown 语法...（Ctrl/⌘ + Enter 提交）"
        />

        {parentComment && (
          <div className="reply-banner">
            <span>回复 @{parentComment.nickname}</span>
            <button type="button" onClick={() => setParentComment(null)} aria-label="取消回复">
              取消回复
            </button>
          </div>
        )}

        <input
          className="comment-hp"
          type="text"
          name="contact_confirm"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />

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
            <span
              className={`comment-counter ${
                formData.content.length >= MAX_COMMENT_LENGTH ? 'is-limit' : ''
              }`.trim()}
              aria-live="polite"
            >
              {formData.content.length}/{MAX_COMMENT_LENGTH}
            </span>
          </div>
          <button
            type="submit"
            className="comment-submit"
            disabled={submitting}
            title="提交评论（Ctrl/⌘ + Enter）"
          >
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

      {commentNotice && <p className="comment-notice">{commentNotice}</p>}
      {commentSubmitError && <p className="state-tip state-tip--error">{commentSubmitError}</p>}
      {commentLoading && <p className="state-tip">正在加载评论...</p>}
      {commentError && <p className="state-tip state-tip--error">{commentError}</p>}

      {!commentLoading && !commentError && (
        <>
          <div className="comment-list">
            {comments.length === 0 && <p className="state-tip">还没有评论，欢迎抢沙发。</p>}
            {commentTree.map((item) => (
              <CommentNode
                key={item.comment_id}
                comment={item}
                depth={0}
                onReply={startReply}
                activeReplyId={parentComment?.id}
              />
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
