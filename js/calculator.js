/**
 * 퇴직금 예상 계산기 - Calculator Module
 *
 * 주의: 이 계산은 "참고용 예상치"입니다.
 * 실제 퇴직금은 회사의 평균임금 산정 기준에 따라 다를 수 있습니다.
 *
 * 계산 방식:
 * - 기본 공식: (1일 평균임금) × 30일 × (재직일수 ÷ 365)
 * - 하한: 기본급만으로 계산
 * - 상한: 기본급 + (연간상여금/12) + 고정수당으로 계산
 * - 최소 범위 폭: 200만원 보장
 * - 표시: 100만원 단위 반올림
 */

const Calculator = {
    /**
     * 최소 범위 폭 (200만원)
     */
    MIN_RANGE_WIDTH: 2000000,

    /**
     * 반올림 단위 (100만원)
     */
    ROUNDING_UNIT: 1000000,

    /**
     * 1년 기준 일수
     */
    DAYS_PER_YEAR: 365,

    /**
     * 1개월 기준 일수 (퇴직금 계산용)
     */
    DAYS_PER_MONTH: 30,

    /**
     * 재직일수 계산
     * @param {Date} startDate - 입사일
     * @param {Date} endDate - 퇴사예정일
     * @returns {number} 재직일수
     */
    calculateWorkingDays(startDate, endDate) {
        const diffTime = endDate.getTime() - startDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return Math.max(0, diffDays);
    },

    /**
     * 퇴직금 예상 범위 계산
     *
     * @param {Object} input - 입력 데이터
     * @param {Date} input.startDate - 입사일
     * @param {Date} input.endDate - 퇴사예정일
     * @param {number} input.monthlySalary - 월 급여 (세전)
     * @param {number} [input.annualBonus=0] - 연간 상여금 (선택)
     * @param {number} [input.monthlyAllowance=0] - 월 고정수당 (선택)
     * @returns {Object} 계산 결과
     */
    calculate(input) {
        const {
            startDate,
            endDate,
            monthlySalary,
            annualBonus = 0,
            monthlyAllowance = 0
        } = input;

        // 1. 재직일수 계산
        const workingDays = this.calculateWorkingDays(startDate, endDate);

        // 2. 1년 미만 체크
        if (workingDays < this.DAYS_PER_YEAR) {
            return {
                type: 'UNDER_ONE_YEAR',
                workingDays: workingDays,
                estimatedRange: this._calculateRange(
                    monthlySalary,
                    annualBonus,
                    monthlyAllowance,
                    workingDays
                )
            };
        }

        // 3. 범위 계산
        const range = this._calculateRange(
            monthlySalary,
            annualBonus,
            monthlyAllowance,
            workingDays
        );

        return {
            type: 'SUCCESS',
            workingDays: workingDays,
            estimatedRange: range
        };
    },

    /**
     * 내부: 범위 계산 로직
     * @private
     */
    _calculateRange(monthlySalary, annualBonus, monthlyAllowance, workingDays) {
        // 하한 계산: 기본급만
        const dailyWageLower = monthlySalary / this.DAYS_PER_MONTH;
        const lowerBound =
            dailyWageLower *
            this.DAYS_PER_MONTH *
            (workingDays / this.DAYS_PER_YEAR);

        // 상한 계산: 기본급 + 상여금 + 수당
        const monthlyBonus = annualBonus / 12;
        const totalMonthly = monthlySalary + monthlyBonus + monthlyAllowance;
        const dailyWageUpper = totalMonthly / this.DAYS_PER_MONTH;
        const upperBound =
            dailyWageUpper *
            this.DAYS_PER_MONTH *
            (workingDays / this.DAYS_PER_YEAR);

        // 범위 조정
        let min = lowerBound;
        let max = upperBound;

        // 상여금/수당이 없으면 기본 범위 폭 적용
        if (annualBonus === 0 && monthlyAllowance === 0) {
            // 기본급의 ±15% 범위로 설정
            min = lowerBound * 0.85;
            max = upperBound * 1.15;
        }

        // 최소 범위 폭 보장 (200만원)
        if (max - min < this.MIN_RANGE_WIDTH) {
            const midpoint = (min + max) / 2;
            min = midpoint - this.MIN_RANGE_WIDTH / 2;
            max = midpoint + this.MIN_RANGE_WIDTH / 2;
        }

        // 100만원 단위 반올림
        min = Math.floor(min / this.ROUNDING_UNIT) * this.ROUNDING_UNIT;
        max = Math.ceil(max / this.ROUNDING_UNIT) * this.ROUNDING_UNIT;

        // 음수 방지
        min = Math.max(0, min);

        // min과 max가 같은 경우 처리
        if (min === max) {
            max += this.ROUNDING_UNIT;
        }

        return {
            min: min,
            max: max
        };
    },

    /**
     * 결과 해석 메시지 생성
     * @param {Object} result - calculate() 결과
     * @returns {string} 해석 메시지
     */
    getInterpretation(result) {
        if (result.type === 'UNDER_ONE_YEAR') {
            return `근무 기간이 ${result.workingDays}일로 1년 미만입니다. 근로기준법 제34조에 따라 퇴직금 지급 의무가 없을 수 있습니다.`;
        }

        const yearsWorked = Math.floor(result.workingDays / this.DAYS_PER_YEAR);
        const monthsWorked = Math.floor(
            (result.workingDays % this.DAYS_PER_YEAR) / 30
        );

        let periodText = '';
        if (yearsWorked > 0) {
            periodText += `${yearsWorked}년 `;
        }
        if (monthsWorked > 0) {
            periodText += `${monthsWorked}개월`;
        }

        return `약 ${periodText.trim()} 근무 기준 예상 범위입니다.`;
    }
};

// 전역 객체로 노출
window.Calculator = Calculator;
