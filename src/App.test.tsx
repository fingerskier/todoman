import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { db } from './lib/db';

describe('Todoman App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await db.todos.clear();
    await db.categories.clear();
  });

  it('supports two-click add, completion toggle, and fuzzy search', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Click 1: open quick-add composer
    const addTrigger = await screen.findByRole('button', { name: /add a todo/i });
    await user.click(addTrigger);

    // Type title
    const titleInput = screen.getByLabelText(/todo title/i);
    await user.type(titleInput, 'Buy espresso beans');

    // Click 2: submit
    const submitBtn = screen.getByRole('button', { name: /^add$/i });
    await user.click(submitBtn);

    // Verify todo appears in list
    await waitFor(() => {
      expect(screen.getByText('Buy espresso beans')).toBeInTheDocument();
    });

    // Fuzzy search with typo ("espreso")
    const searchInput = screen.getByLabelText(/fuzzy search todos/i);
    await user.type(searchInput, 'espreso');
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: /complete "buy espresso beans"/i })).toBeInTheDocument();
    });

    // Clear search and mark todo completed
    await user.clear(searchInput);
    const checkbox = screen.getByRole('checkbox', { name: /complete "buy espresso beans"/i });
    await user.click(checkbox);

    await waitFor(() => {
      expect(screen.getByText(/completed \(1\)/i)).toBeInTheDocument();
    });
  });
});
