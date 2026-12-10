import adapter from '@sveltejs/adapter-static';

const dev = process.env.NODE_ENV === 'development';
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = !dev && process.env.GITHUB_ACTIONS && repo && repo !== `${process.env.GITHUB_REPOSITORY_OWNER}.github.io`
  ? `/${repo}`
  : '';

export default {
  kit: {
    adapter: adapter({ fallback: '404.html' }),
    paths: { base }
  }
};
