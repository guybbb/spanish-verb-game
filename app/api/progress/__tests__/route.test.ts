// @ts-nocheck - Disable TypeScript checking for this file
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { GET, POST, PUT } from '../route';
import { PrismaClient } from '@prisma/client';
import { auth } from '@/auth';
import { sql } from '@vercel/postgres';

// Mock dependencies
vi.mock('@/auth', () => ({
  auth: vi.fn(),
}));

vi.mock('@prisma/client', () => ({
  PrismaClient: vi.fn(() => ({
    userProgress: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  })),
}));

vi.mock('@vercel/postgres', () => ({
  sql: vi.fn(),
}));

describe('Progress API Route', () => {
  let mockRequest: NextRequest;
  let mockPrisma: any;
  
  beforeEach(() => {
    vi.resetAllMocks();
    
    // Setup mock request
    mockRequest = {
      json: vi.fn(),
    } as unknown as NextRequest;
    
    // Setup mock Prisma client
    mockPrisma = new PrismaClient();
    
    // Setup mock auth
    (auth as any).mockResolvedValue({ user: null });
    
    // Setup mock SQL
    (sql as any).mockResolvedValue({ rowCount: 1 });
  });
  
  describe('GET handler', () => {
    it('should return 401 if user is not authenticated', async () => {
      // Setup
      (auth as any).mockResolvedValue({ user: null });
      
      // Execute
      const response = await GET(mockRequest);
      
      // Assert
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: 'Unauthorized - Please log in' });
    });
    
    it('should return user progress if user is authenticated', async () => {
      // Setup
      const mockUserId = 'test@example.com';
      const mockProgress = { verb1: { tense1: { attempts: {}, successes: {}, completed: false } } };
      
      (auth as any).mockResolvedValue({ user: { email: mockUserId } });
      mockPrisma.userProgress.findUnique.mockResolvedValue({ progress: mockProgress });
      
      // Execute
      const response = await GET(mockRequest);
      
      // Assert
      expect(mockPrisma.userProgress.findUnique).toHaveBeenCalledWith({
        where: { userId: mockUserId },
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(mockProgress);
    });
    
    it('should return empty object if no progress exists', async () => {
      // Setup
      const mockUserId = 'test@example.com';
      
      (auth as any).mockResolvedValue({ user: { email: mockUserId } });
      mockPrisma.userProgress.findUnique.mockResolvedValue(null);
      
      // Execute
      const response = await GET(mockRequest);
      
      // Assert
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({});
    });
    
    it('should return 500 if database error occurs', async () => {
      // Setup
      (auth as any).mockResolvedValue({ user: { email: 'test@example.com' } });
      mockPrisma.userProgress.findUnique.mockRejectedValue(new Error('Database error'));
      
      // Execute
      const response = await GET(mockRequest);
      
      // Assert
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'Error getting   progress' });
    });
  });
  
  describe('POST handler', () => {
    it('should return 401 if user is not authenticated', async () => {
      // Setup
      (auth as any).mockResolvedValue({ user: null });
      
      // Execute
      const response = await POST(mockRequest);
      
      // Assert
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: 'Unauthorized - Please log in' });
    });
    
    it('should return 400 if required fields are missing', async () => {
      // Setup
      (auth as any).mockResolvedValue({ user: { email: 'test@example.com' } });
      mockRequest.json.mockResolvedValue({ verb: 'hablar', tense: 'presente' }); // Missing person and isCorrect
      
      // Execute
      const response = await POST(mockRequest);
      
      // Assert
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: 'Missing required fields' });
    });
    
    it('should initialize progress for new verb/tense', async () => {
      // Setup
      const mockUserId = 'test@example.com';
      const mockRequestBody = { verb: 'hablar', tense: 'presente', person: 'yo', isCorrect: true };
      const mockExistingProgress = null; // No existing progress
      
      (auth as any).mockResolvedValue({ user: { email: mockUserId } });
      mockRequest.json.mockResolvedValue(mockRequestBody);
      mockPrisma.userProgress.findUnique.mockResolvedValue(mockExistingProgress);
      mockPrisma.userProgress.upsert.mockResolvedValue({ userId: mockUserId, progress: {} });
      
      // Execute
      const response = await POST(mockRequest);
      
      // Assert
      expect(mockPrisma.userProgress.upsert).toHaveBeenCalledWith({
        where: { userId: mockUserId },
        update: expect.objectContaining({
          progress: expect.objectContaining({
            hablar: {
              presente: {
                attempts: { yo: 1 },
                successes: { yo: 1 },
                completed: false,
              }
            }
          })
        }),
        create: expect.objectContaining({
          userId: mockUserId,
          progress: expect.any(Object)
        }),
      });
      expect(response.status).toBe(200);
    });
    
    it('should update existing progress correctly', async () => {
      // Setup
      const mockUserId = 'test@example.com';
      const mockRequestBody = { verb: 'hablar', tense: 'presente', person: 'yo', isCorrect: true };
      const mockExistingProgress = {
        progress: {
          hablar: {
            presente: {
              attempts: { yo: 1 },
              successes: { yo: 1 },
              completed: false,
            }
          }
        }
      };
      
      (auth as any).mockResolvedValue({ user: { email: mockUserId } });
      mockRequest.json.mockResolvedValue(mockRequestBody);
      mockPrisma.userProgress.findUnique.mockResolvedValue(mockExistingProgress);
      mockPrisma.userProgress.upsert.mockResolvedValue({ userId: mockUserId, progress: {} });
      
      // Execute
      const response = await POST(mockRequest);
      
      // Assert
      expect(mockPrisma.userProgress.upsert).toHaveBeenCalledWith({
        where: { userId: mockUserId },
        update: expect.objectContaining({
          progress: expect.objectContaining({
            hablar: {
              presente: {
                attempts: { yo: 2 },
                successes: { yo: 2 },
                completed: false,
              }
            }
          })
        }),
        create: expect.any(Object),
      });
      expect(response.status).toBe(200);
    });
    
    it('should not increment successes if isCorrect is false', async () => {
      // Setup
      const mockUserId = 'test@example.com';
      const mockRequestBody = { verb: 'hablar', tense: 'presente', person: 'yo', isCorrect: false };
      const mockExistingProgress = {
        progress: {
          hablar: {
            presente: {
              attempts: { yo: 1 },
              successes: { yo: 1 },
              completed: false,
            }
          }
        }
      };
      
      (auth as any).mockResolvedValue({ user: { email: mockUserId } });
      mockRequest.json.mockResolvedValue(mockRequestBody);
      mockPrisma.userProgress.findUnique.mockResolvedValue(mockExistingProgress);
      mockPrisma.userProgress.upsert.mockResolvedValue({ userId: mockUserId, progress: {} });
      
      // Execute
      const response = await POST(mockRequest);
      
      // Assert
      expect(mockPrisma.userProgress.upsert).toHaveBeenCalledWith({
        where: { userId: mockUserId },
        update: expect.objectContaining({
          progress: expect.objectContaining({
            hablar: {
              presente: {
                attempts: { yo: 2 },
                successes: { yo: 1 }, // Should remain 1, not incremented
                completed: false,
              }
            }
          })
        }),
        create: expect.any(Object),
      });
      expect(response.status).toBe(200);
    });
    
    it('should mark verb as completed when criteria are met', async () => {
      // Setup
      const mockUserId = 'test@example.com';
      const mockRequestBody = { verb: 'hablar', tense: 'presente', person: 'yo', isCorrect: true };
      
      // Create progress with 9 attempts and 9 successes (adding 1 more will meet the criteria)
      const mockExistingProgress = {
        progress: {
          hablar: {
            presente: {
              attempts: { yo: 9 },
              successes: { yo: 9 },
              completed: false,
            }
          }
        }
      };
      
      (auth as any).mockResolvedValue({ user: { email: mockUserId } });
      mockRequest.json.mockResolvedValue(mockRequestBody);
      mockPrisma.userProgress.findUnique.mockResolvedValue(mockExistingProgress);
      mockPrisma.userProgress.upsert.mockResolvedValue({ userId: mockUserId, progress: {} });
      
      // Mock Date.now for consistent testing of completedAt timestamp
      const mockDate = new Date('2025-05-09T12:00:00Z');
      vi.spyOn(global, 'Date').mockImplementation(() => mockDate);
      
      // Execute
      const response = await POST(mockRequest);
      
      // Assert
      expect(mockPrisma.userProgress.upsert).toHaveBeenCalledWith({
        where: { userId: mockUserId },
        update: expect.objectContaining({
          progress: expect.objectContaining({
            hablar: {
              presente: {
                attempts: { yo: 10 },
                successes: { yo: 10 },
                completed: true,
                completedAt: mockDate.toISOString(),
              }
            }
          })
        }),
        create: expect.any(Object),
      });
      expect(response.status).toBe(200);
      
      // Restore Date mock
      vi.restoreAllMocks();
    });
    
    it('should not mark verb as completed when success rate is below 90%', async () => {
      // Setup
      const mockUserId = 'test@example.com';
      const mockRequestBody = { verb: 'hablar', tense: 'presente', person: 'yo', isCorrect: true };
      
      // Create progress with 9 attempts but only 8 successes (90% threshold not met)
      const mockExistingProgress = {
        progress: {
          hablar: {
            presente: {
              attempts: { yo: 9 },
              successes: { yo: 8 },
              completed: false,
            }
          }
        }
      };
      
      (auth as any).mockResolvedValue({ user: { email: mockUserId } });
      mockRequest.json.mockResolvedValue(mockRequestBody);
      mockPrisma.userProgress.findUnique.mockResolvedValue(mockExistingProgress);
      mockPrisma.userProgress.upsert.mockResolvedValue({ userId: mockUserId, progress: {} });
      
      // Execute
      const response = await POST(mockRequest);
      
      // Assert
      expect(mockPrisma.userProgress.upsert).toHaveBeenCalledWith({
        where: { userId: mockUserId },
        update: expect.objectContaining({
          progress: expect.objectContaining({
            hablar: {
              presente: {
                attempts: { yo: 10 },
                successes: { yo: 9 },
                completed: false, // Should still be false
              }
            }
          })
        }),
        create: expect.any(Object),
      });
      expect(response.status).toBe(200);
    });
    
    it('should return 500 if database error occurs during POST', async () => {
      // Setup
      (auth as any).mockResolvedValue({ user: { email: 'test@example.com' } });
      mockRequest.json.mockResolvedValue({ verb: 'hablar', tense: 'presente', person: 'yo', isCorrect: true });
      mockPrisma.userProgress.findUnique.mockRejectedValue(new Error('Database error'));
      
      // Execute
      const response = await POST(mockRequest);
      
      // Assert
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'Error updating progress' });
    });
  });
  
  describe('PUT handler', () => {
    it('should return 400 if progress data is missing', async () => {
      // Setup
      mockRequest.json.mockResolvedValue({});
      
      // Execute
      const response = await PUT(mockRequest);
      
      // Assert
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: 'Progress data is required' });
    });
    
    it('should update progress data successfully', async () => {
      // Setup
      const mockProgressData = { 
        hablar: { 
          presente: { 
            attempts: { yo: 10 }, 
            successes: { yo: 9 }, 
            completed: true 
          } 
        } 
      };
      
      mockRequest.json.mockResolvedValue({ progress: mockProgressData });
      
      // Execute
      const response = await PUT(mockRequest);
      
      // Assert
      expect(sql).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE progress SET data'),
        expect.arrayContaining([mockProgressData])
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ success: true });
    });
    
    it('should return 500 if database error occurs during PUT', async () => {
      // Setup
      mockRequest.json.mockResolvedValue({ progress: {} });
      (sql as any).mockRejectedValue(new Error('Database error'));
      
      // Execute
      const response = await PUT(mockRequest);
      
      // Assert
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'Failed to update progress' });
    });
  });
});
