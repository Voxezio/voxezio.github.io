(() => {
  const OWNER = 'Voxezio';
  const REPO = 'voxezio.github.io';
  const REPO_ID = 'R_kgDOKqryIw';
  const CATEGORY_ID = 'DIC_kwDOKqryI84DMnth';
  const TOKEN_KEY = 'voxezio_gh_token_v1';
  const USER_KEY = 'voxezio_gh_user_v1';

  const getToken = () => {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch (_) {
      return '';
    }
  };

  const getUser = () => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  };

  const isOwner = () => {
    const u = getUser();
    return Boolean(u && (u.login || '').toLowerCase() === OWNER.toLowerCase());
  };

  const request = async (path, options = {}) => {
    const token = getToken();
    const headers = {
      Accept: 'application/vnd.github+json',
      ...(options.headers || {})
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`https://api.github.com${path}`, {
      ...options,
      headers
    });
    if (!res.ok) {
      let msg = `GitHub API HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.message) msg = errJson.message;
      } catch (_) {}
      throw new Error(msg);
    }
    if (res.status === 204) return null;
    return res.json();
  };

  const graphql = async (query, variables = {}) => {
    const token = getToken();
    if (!token) throw new Error('Требуется авторизация GitHub');
    const json = await request('/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables })
    });
    if (json.errors && json.errors.length) {
      throw new Error(json.errors[0].message || 'GraphQL error');
    }
    return json.data;
  };

  const loginWithToken = async (rawToken) => {
    const token = (rawToken || '').trim();
    if (!token) throw new Error('Введите GitHub токен');
    localStorage.setItem(TOKEN_KEY, token);
    try {
      const user = await request('/user');
      const profile = {
        login: user.login,
        name: user.name || user.login,
        avatar_url: user.avatar_url,
        html_url: user.html_url
      };
      localStorage.setItem(USER_KEY, JSON.stringify(profile));
      return profile;
    } catch (err) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  const toBase64Utf8 = (str) => btoa(unescape(encodeURIComponent(str)));

  const publishPostsJson = async (postsArray) => {
    if (!getToken()) throw new Error('Требуется авторизация GitHub');
    const path = `/repos/${OWNER}/${REPO}/contents/blog/posts.json`;
    let sha = undefined;
    try {
      const existing = await request(path);
      sha = existing?.sha;
    } catch (_) {}
    const jsonStr = JSON.stringify(postsArray, null, 2) + '\n';
    return request(path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Update blog posts via Admin panel',
        content: toBase64Utf8(jsonStr),
        branch: 'main',
        ...(sha ? { sha } : {})
      })
    });
  };

  const fetchAllDiscussionComments = async () => {
    const query = `
      query($owner: String!, $name: String!) {
        repository(owner: $owner, name: $name) {
          discussions(first: 50, orderBy: {field: UPDATED_AT, direction: DESC}) {
            nodes {
              number
              title
              url
              comments(first: 50) {
                nodes {
                  id
                  body
                  createdAt
                  url
                  author {
                    login
                  }
                }
              }
            }
          }
        }
      }
    `;
    const data = await graphql(query, { owner: OWNER, name: REPO });
    const discussions = data?.repository?.discussions?.nodes || [];
    const list = [];
    discussions.forEach((disc) => {
      (disc.comments?.nodes || []).forEach((c) => {
        list.push({
          id: c.id,
          discussionTitle: disc.title,
          discussionNumber: disc.number,
          url: c.url || disc.url,
          author: c.author?.login || 'github-user',
          date: c.createdAt ? new Date(c.createdAt).toLocaleString('ru-RU') : '—',
          text: c.body || ''
        });
      });
    });
    return list;
  };

  const deleteDiscussionComment = async (commentNodeId) => {
    const mutation = `
      mutation($id: ID!) {
        deleteDiscussionComment(input: { id: $id }) {
          clientMutationId
        }
      }
    `;
    return graphql(mutation, { id: commentNodeId });
  };

  window.VoxezioGitHub = {
    OWNER,
    REPO,
    REPO_ID,
    CATEGORY_ID,
    getToken,
    getUser,
    isOwner,
    loginWithToken,
    logout,
    publishPostsJson,
    fetchAllDiscussionComments,
    deleteDiscussionComment
  };
})();
