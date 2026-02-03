/**
 * 종합소득세 예상 계산기 - Income Tax Calculator Module
 *
 * 적용 기준: 2026년 5월 신고 (2025년 귀속 소득)
 * - 2024년 세법 개정으로 과세표준 구간 조정 (1,200만→1,400만, 4,600만→5,000만)
 * - 해당 세율은 2025년 귀속에도 동일하게 적용
 *
 * 출처:
 * - 국세청: https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2227&cntntsId=7667
 * - 삼쩜삼: https://help.3o3.co.kr
 *
 * 주의: 이 계산은 참고용 예상치입니다.
 * 실제 세액은 국세청 홈택스 또는 세무사에게 확인하세요.
 */

const IncomeTaxCalculator = {
    /**
     * 2025년 종합소득세율 (2024년 귀속)
     * 과세표준 구간 상향 조정됨
     */
    TAX_RATES: [
        { limit: 14000000, rate: 0.06, deduction: 0 },           // 1,400만원 이하: 6%
        { limit: 50000000, rate: 0.15, deduction: 1260000 },     // 5,000만원 이하: 15%
        { limit: 88000000, rate: 0.24, deduction: 5760000 },     // 8,800만원 이하: 24%
        { limit: 150000000, rate: 0.35, deduction: 15440000 },   // 1.5억원 이하: 35%
        { limit: 300000000, rate: 0.38, deduction: 19940000 },   // 3억원 이하: 38%
        { limit: 500000000, rate: 0.40, deduction: 25940000 },   // 5억원 이하: 40%
        { limit: 1000000000, rate: 0.42, deduction: 35940000 },  // 10억원 이하: 42%
        { limit: Infinity, rate: 0.45, deduction: 65940000 }     // 10억원 초과: 45%
    ],

    /**
     * 지방소득세율 (종합소득세의 10%)
     */
    LOCAL_TAX_RATE: 0.1,

    /**
     * 프리랜서/인적용역 경비율 (업종코드 940909 기준)
     * 2024년 귀속 기준
     */
    EXPENSE_RATES: {
        // 단순경비율 (수입 3,600만원 미만 시 적용 가능)
        simple: {
            basic: 0.641,      // 기본율 64.1% (4,000만원까지)
            excess: 0.497,     // 초과율 49.7% (4,000만원 초과분)
            threshold: 40000000 // 기본율 적용 한도
        },
        // 기준경비율 (수입 3,600만원 이상 시 적용)
        standard: {
            rate: 0.119        // 기준경비율 11.9%
        }
    },

    /**
     * 단순경비율 적용 기준 수입금액
     */
    SIMPLE_EXPENSE_THRESHOLD: 36000000, // 3,600만원

    /**
     * 기본 인적공제 (본인)
     */
    BASIC_DEDUCTION: 1500000, // 150만원

    /**
     * 부양가족 1인당 인적공제
     */
    DEPENDENT_DEDUCTION: 1500000, // 150만원

    /**
     * 원천징수 세율 (3.3%)
     */
    WITHHOLDING_RATE: 0.033,

    /**
     * 소득 유형
     */
    INCOME_TYPES: {
        FREELANCER: 'freelancer',      // 프리랜서 (3.3% 원천징수)
        EMPLOYEE_SIDE: 'employee_side', // 직장인 + 부업
        BUSINESS: 'business'           // 개인사업자
    },

    /**
     * 단순경비율로 필요경비 계산
     * @param {number} revenue - 총수입
     * @returns {number} 필요경비
     */
    calculateSimpleExpense(revenue) {
        const { basic, excess, threshold } = this.EXPENSE_RATES.simple;

        if (revenue <= threshold) {
            return revenue * basic;
        }

        // 4,000만원까지 기본율, 초과분은 초과율 적용
        return (threshold * basic) + ((revenue - threshold) * excess);
    },

    /**
     * 기준경비율로 필요경비 계산
     * @param {number} revenue - 총수입
     * @returns {number} 필요경비
     */
    calculateStandardExpense(revenue) {
        return revenue * this.EXPENSE_RATES.standard.rate;
    },

    /**
     * 소득금액 계산 (총수입 - 필요경비)
     * @param {number} revenue - 총수입
     * @param {string} expenseType - 'simple' 또는 'standard'
     * @returns {number} 소득금액
     */
    calculateIncomeAmount(revenue, expenseType) {
        const expense = expenseType === 'simple'
            ? this.calculateSimpleExpense(revenue)
            : this.calculateStandardExpense(revenue);

        return Math.max(0, revenue - expense);
    },

    /**
     * 과세표준 계산 (소득금액 - 소득공제)
     * @param {number} incomeAmount - 소득금액
     * @param {number} deductions - 소득공제 총액
     * @returns {number} 과세표준
     */
    calculateTaxBase(incomeAmount, deductions) {
        return Math.max(0, incomeAmount - deductions);
    },

    /**
     * 소득공제 계산
     * @param {Object} input
     * @param {number} input.dependents - 부양가족 수 (본인 제외)
     * @param {number} [input.pensionPaid=0] - 국민연금 납부액
     * @param {number} [input.healthInsurance=0] - 건강보험 납부액
     * @returns {number} 총 소득공제
     */
    calculateDeductions(input) {
        const { dependents = 0, pensionPaid = 0, healthInsurance = 0 } = input;

        // 기본공제: 본인 + 부양가족
        const personalDeduction = this.BASIC_DEDUCTION + (dependents * this.DEPENDENT_DEDUCTION);

        // 국민연금 공제 (전액)
        const pensionDeduction = pensionPaid;

        // 건강보험 공제 (전액)
        const healthDeduction = healthInsurance;

        return personalDeduction + pensionDeduction + healthDeduction;
    },

    /**
     * 산출세액 계산
     * @param {number} taxBase - 과세표준
     * @returns {number} 산출세액
     */
    calculateTaxAmount(taxBase) {
        if (taxBase <= 0) return 0;

        for (const bracket of this.TAX_RATES) {
            if (taxBase <= bracket.limit) {
                return Math.max(0, taxBase * bracket.rate - bracket.deduction);
            }
        }

        // 최고 구간
        const lastBracket = this.TAX_RATES[this.TAX_RATES.length - 1];
        return taxBase * lastBracket.rate - lastBracket.deduction;
    },

    /**
     * 기납부세액 계산 (3.3% 원천징수)
     * @param {number} revenue - 총수입
     * @returns {number} 기납부세액
     */
    calculateWithholdingTax(revenue) {
        return Math.floor(revenue * this.WITHHOLDING_RATE);
    },

    /**
     * 종합소득세 예상 범위 계산 (메인 함수)
     *
     * @param {Object} input
     * @param {string} input.incomeType - 소득 유형
     * @param {number} input.annualRevenue - 연간 총수입 (세전)
     * @param {number} [input.withholdingTax] - 기납부세액 (미입력 시 3.3% 자동 계산)
     * @param {number} [input.dependents=0] - 부양가족 수
     * @param {number} [input.pensionPaid=0] - 국민연금 납부액
     * @param {number} [input.healthInsurance=0] - 건강보험 납부액
     * @returns {Object} 계산 결과
     */
    calculate(input) {
        const {
            incomeType,
            annualRevenue,
            withholdingTax,
            dependents = 0,
            pensionPaid = 0,
            healthInsurance = 0
        } = input;

        // 1. 기납부세액 (원천징수)
        const prepaidTax = withholdingTax !== undefined && withholdingTax !== null
            ? withholdingTax
            : this.calculateWithholdingTax(annualRevenue);

        // 2. 소득공제 계산
        const deductions = this.calculateDeductions({
            dependents,
            pensionPaid,
            healthInsurance
        });

        // 3. 시나리오 A: 단순경비율 (세금 적게)
        const incomeAmountSimple = this.calculateIncomeAmount(annualRevenue, 'simple');
        const taxBaseSimple = this.calculateTaxBase(incomeAmountSimple, deductions);
        const taxAmountSimple = this.calculateTaxAmount(taxBaseSimple);
        const localTaxSimple = Math.floor(taxAmountSimple * this.LOCAL_TAX_RATE);
        const totalTaxSimple = taxAmountSimple + localTaxSimple;
        const finalTaxSimple = totalTaxSimple - prepaidTax;

        // 4. 시나리오 B: 기준경비율 (세금 많이)
        const incomeAmountStandard = this.calculateIncomeAmount(annualRevenue, 'standard');
        const taxBaseStandard = this.calculateTaxBase(incomeAmountStandard, deductions);
        const taxAmountStandard = this.calculateTaxAmount(taxBaseStandard);
        const localTaxStandard = Math.floor(taxAmountStandard * this.LOCAL_TAX_RATE);
        const totalTaxStandard = taxAmountStandard + localTaxStandard;
        const finalTaxStandard = totalTaxStandard - prepaidTax;

        // 5. 단순경비율 적용 가능 여부
        const canUseSimpleExpense = annualRevenue < this.SIMPLE_EXPENSE_THRESHOLD;

        // 6. 결과 범위 결정
        // 항상 두 시나리오(단순경비율 vs 기준경비율) 범위를 보여줌
        // 단순경비율이 가능하면 더 유리하고, 불가능해도 장부기장 시 비슷한 효과 가능
        let minTax = finalTaxSimple;  // 세금 적음 (단순경비율 또는 장부기장)
        let maxTax = finalTaxStandard; // 세금 많음 (기준경비율)

        // 정렬 (min이 항상 작도록)
        if (minTax > maxTax) {
            [minTax, maxTax] = [maxTax, minTax];
        }

        // 7. 환급/납부 판정
        const isRefund = maxTax < 0; // 최대 세금도 음수면 확실히 환급
        const isPayment = minTax > 0; // 최소 세금도 양수면 확실히 납부
        const isMixed = !isRefund && !isPayment; // 범위에 따라 다름

        return {
            // 입력값
            annualRevenue,
            prepaidTax,
            deductions,
            dependents,

            // 시나리오 A (단순경비율)
            scenarioSimple: {
                expenseRate: '단순경비율',
                incomeAmount: incomeAmountSimple,
                taxBase: taxBaseSimple,
                taxAmount: taxAmountSimple,
                localTax: localTaxSimple,
                totalTax: totalTaxSimple,
                finalTax: finalTaxSimple
            },

            // 시나리오 B (기준경비율)
            scenarioStandard: {
                expenseRate: '기준경비율',
                incomeAmount: incomeAmountStandard,
                taxBase: taxBaseStandard,
                taxAmount: taxAmountStandard,
                localTax: localTaxStandard,
                totalTax: totalTaxStandard,
                finalTax: finalTaxStandard
            },

            // 범위 결과
            range: {
                min: minTax,
                max: maxTax
            },

            // 판정
            canUseSimpleExpense,
            isRefund,
            isPayment,
            isMixed,

            // 환급/납부 범위 (절대값)
            refundRange: {
                min: minTax < 0 ? Math.abs(minTax) : 0,
                max: maxTax < 0 ? Math.abs(maxTax) : 0
            },
            paymentRange: {
                min: minTax > 0 ? minTax : 0,
                max: maxTax > 0 ? maxTax : 0
            }
        };
    },

    /**
     * 결과 해석 메시지 생성
     * @param {Object} result - calculate() 결과
     * @returns {Object} 해석 메시지
     */
    getInterpretation(result) {
        const { isRefund, isPayment, isMixed, range, canUseSimpleExpense } = result;

        let status, message;

        if (isRefund) {
            status = 'refund';
            message = '환급받을 가능성이 높습니다.';
        } else if (isPayment) {
            status = 'payment';
            message = '추가 납부가 필요할 수 있습니다.';
        } else {
            status = 'mixed';
            message = '경비 처리 방식에 따라 환급 또는 납부가 달라질 수 있습니다.';
        }

        const expenseNote = canUseSimpleExpense
            ? '단순경비율 적용이 가능한 수입 규모입니다.'
            : '수입이 3,600만원 이상이므로 기준경비율이 적용됩니다. 장부 기장 시 세금이 줄어들 수 있습니다.';

        return {
            status,
            message,
            expenseNote
        };
    }
};

// 전역 객체로 노출
window.IncomeTaxCalculator = IncomeTaxCalculator;
